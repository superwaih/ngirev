import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import geo from '@/data/donationsGeo.json';
import {
  getConstituencies,
  getConstituency,
  type Constituency,
  type ConstituencyLevel,
} from './constituencies';
import {
  getReviewedLegislativeBoundaries,
  type BoundaryReviewReport,
} from './legislativeBoundaryReview';

interface GeoWard {
  i: string;
  n: string;
}

interface GeoLga {
  i: string;
  n: string;
  wards: GeoWard[];
}

interface GeoState {
  i: string;
  n: string;
  lgas: GeoLga[];
}

interface GeoRegister {
  states: GeoState[];
}

type PuFile = Record<string, [string, string, number][]>;

export interface ConstituencyMember {
  stateId: string;
  lgaId: string;
  lgaName: string;
  wardIds: string[] | null;
}

export interface ConstituencyMembership {
  constituencyId: string;
  status: 'resolved' | 'unresolved';
  members: ConstituencyMember[];
  pollingUnitCount: number | null;
  registeredVoters: number | null;
  boundaryVersion?: string;
  boundaryLabel?: string;
  reviewSource?: 'official-catalogue' | 'edonkast-snapshot' | 'edonkast-mundx-snapshots';
  reason?: string;
}

const GEO = geo as unknown as GeoRegister;
const REVIEW = getReviewedLegislativeBoundaries(getConstituencies(), GEO.states);
const puCache = new Map<string, PuFile>();
const membershipCache = new Map<string, ConstituencyMembership>();
const INEC_NAME_ALIASES: Array<[RegExp, string]> = [
  // Explicit legacy-workbook spellings; these are not fuzzy matches.
  [/\bNASSARAWA EGGON\b/g, 'NASARAWA EGGON'],
  [/\bNASARAWA EGON\b/g, 'NASARAWA EGGON'],
  [/\bNASSARAWA\b/g, 'NASARAWA'],
  [/\bAKAWANGA\b/g, 'AKWANGA'],
];

function normalize(value: string): string {
  let normalized = value
    .toUpperCase()
    .normalize('NFKD')
    .replace(/[’']/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  for (const [spelling, canonical] of INEC_NAME_ALIASES) {
    normalized = normalized.replace(spelling, canonical);
  }
  return normalized;
}

function stateFor(record: Constituency): GeoState | undefined {
  const wanted = record.state === 'FCT' ? 'FCT' : normalize(record.state);
  return GEO.states.find(state => normalize(state.n) === wanted);
}

function isPartialComposition(composition: string): boolean {
  return /\bPART\b/i.test(composition)
    || /\bWARDS?\b/i.test(composition)
    || /\bWARD\s*\d/i.test(composition);
}

function lgasNamedByComposition(record: Constituency, state: GeoState): GeoLga[] {
  let remaining = normalize(record.composition);
  const matched: GeoLga[] = [];
  // Longest first prevents NASARAWA from also matching the explicit
  // NASARAWA EGGON name in the same source phrase.
  const longestFirst = [...state.lgas].sort(
    (a, b) => normalize(b.n).length - normalize(a.n).length,
  );
  for (const lga of longestFirst) {
    const phrase = normalize(lga.n);
    const pattern = new RegExp(`(?:^| )${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?= |$)`, 'g');
    if (!pattern.test(remaining)) continue;
    matched.push(lga);
    remaining = remaining.replace(pattern, ' ');
  }
  return matched;
}

function exactWholeLga(record: Constituency, state: GeoState): GeoLga | undefined {
  if (!/\bENTIRE\b/i.test(record.composition)) return undefined;
  return state.lgas.find(lga => normalize(lga.n) === normalize(record.name));
}

function directMembers(record: Constituency): ConstituencyMember[] {
  const state = stateFor(record);
  if (!state || isPartialComposition(record.composition)) return [];

  if (record.level === 'state_assembly') {
    const lga = exactWholeLga(record, state);
    return lga ? [{
      stateId: state.i,
      lgaId: lga.i,
      lgaName: lga.n,
      wardIds: null,
    }] : [];
  }

  return lgasNamedByComposition(record, state).map(lga => ({
    stateId: state.i,
    lgaId: lga.i,
    lgaName: lga.n,
    wardIds: null,
  }));
}

function levelStatePartitionIsExact(
  level: Extract<ConstituencyLevel, 'senatorial' | 'federal'>,
  state: GeoState,
): boolean {
  const stateName = state.n === 'FCT' ? 'FCT' : state.n;
  const records = getConstituencies({ level, state: stateName });
  const counts = new Map(state.lgas.map(lga => [lga.i, 0]));
  for (const record of records) {
    if (isPartialComposition(record.composition)) return false;
    for (const member of directMembers(record)) {
      counts.set(member.lgaId, (counts.get(member.lgaId) ?? 0) + 1);
    }
  }
  return counts.size === state.lgas.length && [...counts.values()].every(count => count === 1);
}

function loadStatePus(stateId: string): PuFile {
  const cached = puCache.get(stateId);
  if (cached) return cached;
  const file = join(process.cwd(), 'src', 'data', 'pus', `${stateId}.json`);
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as PuFile;
  puCache.set(stateId, parsed);
  return parsed;
}

function summarizeMembers(members: ConstituencyMember[]): {
  pollingUnitCount: number;
  registeredVoters: number;
} {
  let pollingUnitCount = 0;
  let registeredVoters = 0;
  for (const member of members) {
    const puFile = loadStatePus(member.stateId);
    const state = GEO.states.find(item => item.i === member.stateId);
    const lga = state?.lgas.find(item => item.i === member.lgaId);
    if (!lga) continue;
    const wards = member.wardIds
      ? lga.wards.filter(ward => member.wardIds!.includes(ward.i))
      : lga.wards;
    for (const ward of wards) {
      for (const unit of puFile[`${lga.i}-${ward.i}`] ?? []) {
        pollingUnitCount += 1;
        registeredVoters += Number(unit[2]) || 0;
      }
    }
  }
  return { pollingUnitCount, registeredVoters };
}

export function getConstituencyMembership(id: string): ConstituencyMembership {
  const cached = membershipCache.get(id);
  if (cached) return cached;
  const record = getConstituency(id);
  if (!record) {
    return {
      constituencyId: id,
      status: 'unresolved',
      members: [],
      pollingUnitCount: null,
      registeredVoters: null,
      reason: 'Constituency was not found in the official INEC catalogue',
    };
  }
  const state = stateFor(record);
  const reviewedMembers = REVIEW.memberships.get(record.id);
  const members = reviewedMembers ?? directMembers(record);
  const rejectedSnapshotPartition = state
    ? REVIEW.report.diagnostics.some(diagnostic =>
      diagnostic.startsWith(`${record.level}/${state.n}:`)
      && diagnostic.includes('partition'))
    : false;
  let reason: string | undefined;
  if (!state) {
    reason = 'State could not be matched to the canonical polling-unit register';
  } else if (rejectedSnapshotPartition) {
    reason = 'The reviewed EdonKast snapshot does not form a complete, non-overlapping state partition';
  } else if (!members.length) {
    reason = isPartialComposition(record.composition)
      ? 'INEC lists a split LGA or ward composition without enough canonical ward identifiers'
      : 'INEC composition could not be matched exactly to the canonical geography';
  } else if (
    !reviewedMembers
    &&
    (record.level === 'senatorial' || record.level === 'federal')
    && !levelStatePartitionIsExact(record.level, state)
  ) {
    reason = 'The official composition does not form a complete, non-overlapping state partition';
  }
  const result: ConstituencyMembership = reason
    ? {
      constituencyId: id,
      status: 'unresolved',
      members: [],
      pollingUnitCount: null,
      registeredVoters: null,
      reason,
    }
    : {
      constituencyId: id,
      status: 'resolved',
      members,
      ...summarizeMembers(members),
      boundaryVersion: 'inec-2023-reused-for-2027',
      boundaryLabel: '2023 boundaries reused for 2027',
      reviewSource: reviewedMembers
        ? REVIEW.mundxMembershipIds.has(record.id)
          ? 'edonkast-mundx-snapshots'
          : 'edonkast-snapshot'
        : 'official-catalogue',
    };
  membershipCache.set(id, result);
  return result;
}

export function getBoundaryReviewReport(): BoundaryReviewReport {
  return REVIEW.report;
}

export function getConstituencyMembershipReport(): {
  resolved: number;
  unresolved: number;
  byLevel: Record<ConstituencyLevel, { resolved: number; unresolved: number }>;
  byState: Record<string, { resolved: number; unresolved: number }>;
  exceptions: ConstituencyMembership[];
} {
  const entries = getConstituencies().map(record => ({
    record,
    membership: getConstituencyMembership(record.id),
  }));
  const exceptions = entries
    .map(entry => entry.membership)
    .filter(result => result.status === 'unresolved');
  const byLevel: Record<ConstituencyLevel, { resolved: number; unresolved: number }> = {
    senatorial: { resolved: 0, unresolved: 0 },
    federal: { resolved: 0, unresolved: 0 },
    state_assembly: { resolved: 0, unresolved: 0 },
  };
  const byState: Record<string, { resolved: number; unresolved: number }> = {};
  for (const { record, membership } of entries) {
    const bucket = membership.status === 'resolved' ? 'resolved' : 'unresolved';
    byLevel[record.level][bucket] += 1;
    byState[record.state] ??= { resolved: 0, unresolved: 0 };
    byState[record.state][bucket] += 1;
  }
  return {
    resolved: entries.length - exceptions.length,
    unresolved: exceptions.length,
    byLevel,
    byState,
    exceptions,
  };
}

export function constituencyPollingUnits(id: string): Array<{
  stateId: string;
  lgaId: string;
  wardId: string;
  puId: string;
  name: string;
  registeredVoters: number;
}> {
  const membership = getConstituencyMembership(id);
  if (membership.status !== 'resolved') {
    throw new Error(membership.reason ?? 'Constituency membership is unresolved');
  }
  const units = [];
  for (const member of membership.members) {
    const puFile = loadStatePus(member.stateId);
    const state = GEO.states.find(item => item.i === member.stateId)!;
    const lga = state.lgas.find(item => item.i === member.lgaId)!;
    const wards = member.wardIds
      ? lga.wards.filter(ward => member.wardIds!.includes(ward.i))
      : lga.wards;
    for (const ward of wards) {
      for (const [puId, name, registeredVoters] of puFile[`${lga.i}-${ward.i}`] ?? []) {
        units.push({
          stateId: member.stateId,
          lgaId: member.lgaId,
          wardId: ward.i,
          puId,
          name,
          registeredVoters: Number(registeredVoters) || 0,
        });
      }
    }
  }
  return units;
}