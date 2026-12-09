import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Constituency, ConstituencyLevel } from './constituencies';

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

interface SnapshotSource {
  publisher: string;
  baseUrl: string;
  documentationUrl: string;
  retrievedAt: string;
}

interface SnapshotWard {
  lga: string;
  ward: string;
}

interface SnapshotSeat {
  state: string;
  name: string;
  wards: SnapshotWard[];
}

interface BoundarySnapshot {
  version: number;
  source: SnapshotSource;
  senatorial: Array<{ state: string; name: string; lgas: string[] }>;
  federal: SnapshotSeat[];
  stateAssembly: SnapshotSeat[];
}

interface MundxSeat {
  code: string;
  state: string;
  name: string;
  composition: string;
  page: string;
}

interface MundxSnapshot {
  version: number;
  source: {
    publisher: string;
    baseUrl: string;
    directoryUrl: string;
    retrievedAt: string;
  };
  senatorial: MundxSeat[];
  federal: Array<MundxSeat & { wholeLgas: boolean }>;
}

export interface ReviewedBoundaryMember {
  stateId: string;
  lgaId: string;
  lgaName: string;
  wardIds: string[] | null;
}

export interface BoundaryReviewReport {
  source: {
    file: string;
    publisher: string;
    baseUrl: string;
    documentationUrl: string;
    retrievedAt: string;
    sha256: string;
    expectedSha256: string;
    expectedCounts: Record<ConstituencyLevel, number>;
  };
  additionalSource: {
    file: string;
    publisher: string;
    baseUrl: string;
    directoryUrl: string;
    retrievedAt: string;
    sha256: string;
    expectedSha256: string;
    expectedCounts: { senatorial: number; federal: number };
  };
  accepted: Record<ConstituencyLevel, number>;
  rejected: Record<ConstituencyLevel, number>;
  diagnostics: string[];
}

interface ReviewBuild {
  memberships: Map<string, ReviewedBoundaryMember[]>;
  mundxMembershipIds: Set<string>;
  report: BoundaryReviewReport;
}

const SOURCE_FILE = 'edonkastLegislativeBoundaries.json';
const SOURCE_SHA256 = '0534f748948275e21952563f02a58e1d6fde633741d92aa25108a91b98e92cce';
const MUNDX_SOURCE_FILE = 'mundxLegislativeBoundaries.json';
const MUNDX_SOURCE_SHA256 = 'e2ecb515b1fcc266e976c8da42bb35200744a42bf5503c92ef70161371b434a3';
const MUNDX_EXPECTED_COUNTS = { senatorial: 109, federal: 360 };
const EXPECTED_COUNTS: Record<ConstituencyLevel, number> = {
  senatorial: 109,
  federal: 360,
  state_assembly: 990,
};

/*
 * These aliases are deliberately full state/name identities. They are the
 * reviewed spelling mistakes in the snapshot, not fuzzy matching rules.
 * The value is an identity in the checked-in INEC catalogue, which remains
 * the sole source of constituency codes.
 */
const IDENTITY_ALIASES = new Map<string, string>([
  ['senatorial|FCT|ABUJA', 'senatorial|FCT|FEDERAL CAPITAL TERRITORY'],
  ['senatorial|NASARAWA|NASARAWA NORTH', 'senatorial|NASARAWA|NASSARAWA NORTH'],
  ['senatorial|NASARAWA|NASARAWA SOUTH', 'senatorial|NASARAWA|NASSARAWA SOUTH'],
  ['senatorial|NASARAWA|NASARAWA WEST', 'senatorial|NASARAWA|NASSARAWA WEST'],
  ['federal|AKWA IBOM|IKOT EKPENE ESSIEN UDIM OBOT AKARA F', 'federal|AKWA IBOM|IKOT EKPENE ESSIEN UDIM OBOT AKARA'],
  ['federal|CROSS RIVER|CALABAR MUNICIPALITY ODUKPANI', 'federal|CROSS RIVER|CALABAR MUNICIPAL ODUKPANI'],
  ['federal|EBONYI|FIKPO NORTH AFIKPO SOUTH', 'federal|EBONYI|AFIKPO NORTH AFIKPO SOUTH'],
  ['federal|IMO|AHIAZU MBAISE EZINHITTE', 'federal|IMO|AHIAZU MBAISE EZINIHITTE'],
  ['federal|PLATEAU|MIKANG QUA ANPAN SHEDAM', 'federal|PLATEAU|MIKANG QUA AN PAN SHEDAM'],
  ['state_assembly|NASARAWA|NASARAWA', 'state_assembly|NASARAWA|NASSARAWA'],
]);
const MUNDX_IDENTITY_ALIASES = new Map<string, string>([
  ['senatorial|FCT|FCT', 'senatorial|FCT|FEDERAL CAPITAL TERRITORY'],
]);

// Canonical register spelling corrections, each exact and intentionally small.
const LGA_ALIASES = new Map<string, string>([
  ['IHIALA', 'IHALA'],
]);
const WARD_ALIASES = new Map<string, string>([
  ['IKONO|1TAK', 'IKONO|ITAK'],
  ['ABADAM|FUGUWA', 'ABADAM|FOUGUWA'],
  ['ABADAM|MALAM KAUNARI', 'ABADAM|MALLAM KAUNARI'],
  ['ABADAM|MALLAMFATORI KESSA', 'ABADAM|MALLAM FATORI KESSA A'],
]);

let cached: ReviewBuild | null = null;

function canonical(value: string): string {
  return value
    .toUpperCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stateKey(value: string): string {
  const key = canonical(value);
  return key === 'ABUJA' || key === 'FCT ABUJA' ? 'FCT' : key;
}

function identityKey(level: ConstituencyLevel, state: string, name: string): string {
  return `${level}|${stateKey(state)}|${canonical(name)}`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: string[]): boolean {
  const actual = Object.keys(value).sort();
  return actual.length === keys.length && actual.every((key, index) => key === [...keys].sort()[index]);
}

function isStringRecord(value: unknown, keys: string[]): value is Record<string, string> {
  return isPlainObject(value)
    && hasExactKeys(value, keys)
    && keys.every(key => typeof value[key] === 'string' && value[key].length > 0);
}

function parseSnapshot(raw: Buffer): BoundarySnapshot {
  let value: unknown;
  try {
    value = JSON.parse(raw.toString('utf8'));
  } catch {
    throw new Error('edonkast snapshot is not valid JSON');
  }
  if (!isPlainObject(value) || !hasExactKeys(value, ['version', 'source', 'senatorial', 'federal', 'stateAssembly'])) {
    throw new Error('edonkast snapshot has an unexpected top-level schema');
  }
  if (value.version !== 1 || !isStringRecord(value.source, ['publisher', 'baseUrl', 'documentationUrl', 'retrievedAt'])) {
    throw new Error('edonkast snapshot has invalid version or source metadata');
  }
  if (value.source.publisher !== 'EdonKast'
    || value.source.baseUrl !== 'https://api.edonkast.com/api/v1'
    || value.source.documentationUrl !== 'https://api.edonkast.com/docs'
    || Number.isNaN(Date.parse(value.source.retrievedAt))) {
    throw new Error('edonkast snapshot source metadata is not the reviewed source');
  }
  if (!Array.isArray(value.senatorial) || !Array.isArray(value.federal) || !Array.isArray(value.stateAssembly)) {
    throw new Error('edonkast snapshot seat collections are invalid');
  }
  const validSenate = value.senatorial.every(seat =>
    isPlainObject(seat)
    && hasExactKeys(seat, ['state', 'name', 'lgas'])
    && typeof seat.state === 'string'
    && seat.state.length > 0
    && typeof seat.name === 'string'
    && seat.name.length > 0
    && Array.isArray(seat.lgas)
    && seat.lgas.length > 0
    && seat.lgas.every(lga => typeof lga === 'string' && lga.length > 0));
  const validWardSeats = (seats: unknown[]) => seats.every(seat =>
    isPlainObject(seat)
    && hasExactKeys(seat, ['state', 'name', 'wards'])
    && typeof seat.state === 'string'
    && seat.state.length > 0
    && typeof seat.name === 'string'
    && seat.name.length > 0
    && Array.isArray(seat.wards)
    && seat.wards.length > 0
    && seat.wards.every(ward => isStringRecord(ward, ['lga', 'ward'])));
  if (!validSenate || !validWardSeats(value.federal) || !validWardSeats(value.stateAssembly)) {
    throw new Error('edonkast snapshot contains a malformed seat');
  }
  return value as unknown as BoundarySnapshot;
}

function parseMundxSnapshot(raw: Buffer): MundxSnapshot {
  let value: unknown;
  try {
    value = JSON.parse(raw.toString('utf8'));
  } catch {
    throw new Error('Mundx snapshot is not valid JSON');
  }
  if (!isPlainObject(value) || !hasExactKeys(value, ['version', 'source', 'senatorial', 'federal'])) {
    throw new Error('Mundx snapshot has an unexpected top-level schema');
  }
  if (value.version !== 1
    || !isPlainObject(value.source)
    || !hasExactKeys(value.source, ['publisher', 'baseUrl', 'directoryUrl', 'retrievedAt'])
    || !isStringRecord(value.source, ['publisher', 'baseUrl', 'directoryUrl', 'retrievedAt'])) {
    throw new Error('Mundx snapshot has invalid version or source metadata');
  }
  if (value.source.publisher !== 'Mundx Analytics'
    || value.source.baseUrl !== 'https://mundx.com'
    || value.source.directoryUrl !== 'https://mundx.com/elections.html'
    || Number.isNaN(Date.parse(value.source.retrievedAt))) {
    throw new Error('Mundx snapshot source metadata is not the reviewed source');
  }
  if (!Array.isArray(value.senatorial) || !Array.isArray(value.federal)) {
    throw new Error('Mundx snapshot seat collections are invalid');
  }
  const validSeat = (seat: unknown): seat is MundxSeat =>
    isPlainObject(seat)
    && isStringRecord(seat, ['code', 'state', 'name', 'composition', 'page']);
  if (!value.senatorial.every(seat =>
    validSeat(seat) && hasExactKeys(seat as unknown as Record<string, unknown>, ['code', 'state', 'name', 'composition', 'page']))
    || !value.federal.every(seat =>
      isPlainObject(seat)
      && hasExactKeys(seat, ['code', 'state', 'name', 'composition', 'wholeLgas', 'page'])
      && typeof seat.wholeLgas === 'boolean'
      && ['code', 'state', 'name', 'composition', 'page']
        .every(key => typeof seat[key] === 'string' && seat[key].length > 0))) {
    throw new Error('Mundx snapshot contains a malformed seat');
  }
  return value as unknown as MundxSnapshot;
}

function exactRecord(
  level: ConstituencyLevel,
  state: string,
  name: string,
  recordsByIdentity: Map<string, Constituency[]>,
): Constituency | null {
  const sourceIdentity = identityKey(level, state, name);
  const identity = IDENTITY_ALIASES.get(sourceIdentity) ?? sourceIdentity;
  const matches = recordsByIdentity.get(identity) ?? [];
  return matches.length === 1 ? matches[0] : null;
}

function exactMundxRecord(
  level: Extract<ConstituencyLevel, 'senatorial' | 'federal'>,
  seat: MundxSeat,
  recordsByCode: Map<string, Constituency>,
): Constituency | null {
  const record = recordsByCode.get(seat.code);
  if (!record || record.level !== level || stateKey(record.state) !== stateKey(seat.state)) return null;
  const sourceIdentity = identityKey(level, seat.state, seat.name);
  const expectedIdentity = MUNDX_IDENTITY_ALIASES.get(sourceIdentity) ?? sourceIdentity;
  return expectedIdentity === identityKey(record.level, record.state, record.name) ? record : null;
}

function exactState(states: GeoState[], name: string): GeoState | null {
  const matches = states.filter(state => stateKey(state.n) === stateKey(name));
  return matches.length === 1 ? matches[0] : null;
}

function exactLga(state: GeoState, name: string): GeoLga | null {
  const rawKey = canonical(name);
  const wanted = LGA_ALIASES.get(rawKey) ?? rawKey;
  const matches = state.lgas.filter(lga => canonical(lga.n) === wanted);
  return matches.length === 1 ? matches[0] : null;
}

function exactWard(lga: GeoLga, name: string): GeoWard | null {
  const rawKey = `${canonical(lga.n)}|${canonical(name)}`;
  const wanted = WARD_ALIASES.get(rawKey)?.split('|')[1] ?? canonical(name);
  const matches = lga.wards.filter(ward => canonical(ward.n) === wanted);
  return matches.length === 1 ? matches[0] : null;
}

function lgasNamedInText(state: GeoState, ...values: string[]): GeoLga[] {
  const text = canonical(values.join(' '));
  return state.lgas.filter(lga => {
    const phrase = canonical(lga.n);
    const pattern = new RegExp(`(?:^| )${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?= |$)`);
    return pattern.test(text);
  });
}

function partitionCounts(
  state: GeoState,
  stateRecords: Constituency[],
  candidates: Map<string, ReviewedBoundaryMember[]>,
  unit: 'lga' | 'ward',
): { complete: boolean; overlaps: number; omissions: number } {
  if (!stateRecords.length || stateRecords.some(record => !candidates.has(record.id))) {
    return { complete: false, overlaps: 0, omissions: 0 };
  }
  const counts = new Map<string, number>();
  for (const lga of state.lgas) {
    if (unit === 'lga') counts.set(lga.i, 0);
    else for (const ward of lga.wards) counts.set(`${lga.i}-${ward.i}`, 0);
  }
  for (const record of stateRecords) {
    for (const member of candidates.get(record.id)!) {
      if (unit === 'lga') {
        counts.set(member.lgaId, (counts.get(member.lgaId) ?? 0) + 1);
      } else {
        const lga = state.lgas.find(item => item.i === member.lgaId);
        const wardIds = member.wardIds ?? lga?.wards.map(ward => ward.i) ?? [];
        for (const wardId of wardIds) {
          const key = `${member.lgaId}-${wardId}`;
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
      }
    }
  }
  const overlaps = [...counts.values()].filter(count => count > 1).length;
  const omissions = [...counts.values()].filter(count => count === 0).length;
  return { complete: true, overlaps, omissions };
}

function buildSenate(
  seats: BoundarySnapshot['senatorial'],
  mundxSeats: MundxSnapshot['senatorial'],
  records: Constituency[],
  states: GeoState[],
  memberships: Map<string, ReviewedBoundaryMember[]>,
  mundxMembershipIds: Set<string>,
  diagnostics: string[],
): void {
  const identities = records.reduce((map, record) => {
    if (record.level !== 'senatorial') return map;
    const key = identityKey(record.level, record.state, record.name);
    map.set(key, [...(map.get(key) ?? []), record]);
    return map;
  }, new Map<string, Constituency[]>());
  const candidates = new Map<string, ReviewedBoundaryMember[]>();
  let identityErrors = 0;
  let geographyErrors = 0;
  for (const seat of seats) {
    const record = exactRecord('senatorial', seat.state, seat.name, identities);
    const state = exactState(states, seat.state);
    const lgas = state ? seat.lgas.map(name => exactLga(state, name)) : [];
    if (!record || !state) {
      identityErrors += 1;
    } else if (lgas.some(lga => !lga) || new Set(lgas.map(lga => lga!.i)).size !== lgas.length) {
      geographyErrors += 1;
    } else {
      candidates.set(record.id, lgas.map(lga => ({
        stateId: state.i,
        lgaId: lga!.i,
        lgaName: lga!.n,
        wardIds: null,
      })));
    }
  }
  const augmented = new Map(candidates);
  const recordsByCode = new Map(records
    .filter(record => record.level === 'senatorial')
    .map(record => [record.code, record]));
  for (const seat of mundxSeats) {
    const record = exactMundxRecord('senatorial', seat, recordsByCode);
    const state = exactState(states, seat.state);
    if (!record || !state) continue;
    const byId = new Map((candidates.get(record.id) ?? []).map(member => [member.lgaId, member]));
    for (const lga of lgasNamedInText(state, seat.composition)) {
      byId.set(lga.i, { stateId: state.i, lgaId: lga.i, lgaName: lga.n, wardIds: null });
    }
    if (byId.size) augmented.set(record.id, [...byId.values()]);
  }
  commitLgaPartitions(
    'senatorial',
    records,
    states,
    candidates,
    augmented,
    memberships,
    mundxMembershipIds,
    diagnostics,
  );
  if (identityErrors) diagnostics.push(`senatorial: ${identityErrors} snapshot seat(s) lack an exact INEC state/name identity`);
  if (geographyErrors) diagnostics.push(`senatorial: ${geographyErrors} snapshot seat(s) contain an unknown, ambiguous, or duplicate canonical LGA`);
}

function commitLgaPartitions(
  level: Extract<ConstituencyLevel, 'senatorial'>,
  records: Constituency[],
  states: GeoState[],
  candidates: Map<string, ReviewedBoundaryMember[]>,
  augmented: Map<string, ReviewedBoundaryMember[]>,
  memberships: Map<string, ReviewedBoundaryMember[]>,
  mundxMembershipIds: Set<string>,
  diagnostics: string[],
): void {
  for (const state of states) {
    const stateRecords = records.filter(record => record.level === level && stateKey(record.state) === stateKey(state.n));
    const primary = partitionCounts(state, stateRecords, candidates, 'lga');
    const withMundx = partitionCounts(state, stateRecords, augmented, 'lga');
    const chosen = primary.complete && !primary.overlaps && !primary.omissions
      ? candidates
      : withMundx.complete && !withMundx.overlaps && !withMundx.omissions
        ? augmented
        : null;
    if (!chosen) {
      const result = withMundx.complete ? withMundx : primary;
      if (result.complete) {
        diagnostics.push(`${level}/${state.n}: partition has ${result.overlaps} overlapping and ${result.omissions} omitted canonical LGA(s)`);
      } else {
        diagnostics.push(`${level}/${state.n}: incomplete partition; one or more INEC seats lack an exact snapshot mapping`);
      }
      continue;
    }
    if (!stateRecords.length) {
      diagnostics.push(`${level}/${state.n}: incomplete partition; one or more INEC seats lack an exact snapshot mapping`);
      continue;
    }
    for (const record of stateRecords) {
      memberships.set(record.id, chosen.get(record.id)!);
      if (chosen === augmented) mundxMembershipIds.add(record.id);
    }
  }
}

function buildWardLevel(
  level: Extract<ConstituencyLevel, 'federal' | 'state_assembly'>,
  seats: SnapshotSeat[],
  mundxSeats: MundxSnapshot['federal'],
  records: Constituency[],
  states: GeoState[],
  memberships: Map<string, ReviewedBoundaryMember[]>,
  mundxMembershipIds: Set<string>,
  diagnostics: string[],
): void {
  const identities = records.reduce((map, record) => {
    if (record.level !== level) return map;
    const key = identityKey(record.level, record.state, record.name);
    map.set(key, [...(map.get(key) ?? []), record]);
    return map;
  }, new Map<string, Constituency[]>());
  const candidates = new Map<string, ReviewedBoundaryMember[]>();
  let identityErrors = 0;
  let geographyErrors = 0;
  for (const seat of seats) {
    const record = exactRecord(level, seat.state, seat.name, identities);
    const state = exactState(states, seat.state);
    if (!record || !state) {
      identityErrors += 1;
      continue;
    }
    const resolved = seat.wards.map(item => {
      const lga = exactLga(state, item.lga);
      const ward = lga && exactWard(lga, item.ward);
      return lga && ward ? { lga, ward } : null;
    });
    const valid = resolved.filter((match): match is { lga: GeoLga; ward: GeoWard } => match !== null);
    const keys = valid.map(match => `${match.lga.i}-${match.ward.i}`);
    if (valid.length !== resolved.length) {
      geographyErrors += 1;
    }
    if (new Set(keys).size !== keys.length) {
      geographyErrors += 1;
      continue;
    }
    const byLga = new Map<string, ReviewedBoundaryMember>();
    for (const match of valid) {
      const member = byLga.get(match.lga.i) ?? {
        stateId: state.i,
        lgaId: match.lga.i,
        lgaName: match.lga.n,
        wardIds: [],
      };
      member.wardIds!.push(match.ward.i);
      byLga.set(match.lga.i, member);
    }
    candidates.set(record.id, [...byLga.values()]);
  }
  const augmented = new Map(candidates);
  if (level === 'federal') {
    const recordsByCode = new Map(records
      .filter(record => record.level === 'federal')
      .map(record => [record.code, record]));
    for (const seat of mundxSeats) {
      if (!seat.wholeLgas) continue;
      const record = exactMundxRecord('federal', seat, recordsByCode);
      const state = exactState(states, seat.state);
      if (!record || !state) continue;
      const lgaIds = new Set((candidates.get(record.id) ?? []).map(member => member.lgaId));
      for (const lga of lgasNamedInText(state, seat.composition)) {
        lgaIds.add(lga.i);
      }
      if (!lgaIds.size) continue;
      augmented.set(record.id, [...lgaIds].map(lgaId => {
        const lga = state.lgas.find(item => item.i === lgaId)!;
        return { stateId: state.i, lgaId, lgaName: lga.n, wardIds: null };
      }));
    }
  }

  for (const state of states) {
    if (level === 'state_assembly' && stateKey(state.n) === 'FCT') continue;
    const stateRecords = records.filter(record => record.level === level && stateKey(record.state) === stateKey(state.n));
    const primary = partitionCounts(state, stateRecords, candidates, 'ward');
    const withMundx = level === 'federal'
      ? partitionCounts(state, stateRecords, augmented, 'ward')
      : primary;
    const chosen = primary.complete && !primary.overlaps && !primary.omissions
      ? candidates
      : withMundx.complete && !withMundx.overlaps && !withMundx.omissions
        ? augmented
        : null;
    if (!chosen) {
      const result = withMundx.complete ? withMundx : primary;
      if (result.complete) {
        diagnostics.push(`${level}/${state.n}: partition has ${result.overlaps} overlapping and ${result.omissions} omitted canonical ward(s)`);
      } else {
        diagnostics.push(`${level}/${state.n}: incomplete partition; one or more INEC seats lack an exact snapshot mapping`);
      }
      continue;
    }
    for (const record of stateRecords) {
      memberships.set(record.id, chosen.get(record.id)!);
      if (chosen === augmented && level === 'federal') mundxMembershipIds.add(record.id);
    }
  }
  if (level === 'state_assembly') diagnostics.push('state_assembly/FCT: N/A; FCT has no State House of Assembly');
  if (identityErrors) diagnostics.push(`${level}: ${identityErrors} snapshot seat(s) lack an exact INEC state/name identity`);
  if (geographyErrors) diagnostics.push(`${level}: ${geographyErrors} snapshot seat(s) contain an unknown, ambiguous, or duplicate canonical (LGA, ward) member`);
}

export function getReviewedLegislativeBoundaries(
  records: Constituency[],
  states: GeoState[],
): ReviewBuild {
  if (cached) return cached;
  const path = join(process.cwd(), 'src', 'data', SOURCE_FILE);
  const raw = readFileSync(path);
  const checksum = createHash('sha256').update(raw).digest('hex');
  if (checksum !== SOURCE_SHA256) {
    throw new Error(`edonkast snapshot checksum mismatch: expected ${SOURCE_SHA256}, received ${checksum}`);
  }
  const snapshot = parseSnapshot(raw);
  const mundxPath = join(process.cwd(), 'src', 'data', MUNDX_SOURCE_FILE);
  const mundxRaw = readFileSync(mundxPath);
  const mundxChecksum = createHash('sha256').update(mundxRaw).digest('hex');
  if (mundxChecksum !== MUNDX_SOURCE_SHA256) {
    throw new Error(`Mundx snapshot checksum mismatch: expected ${MUNDX_SOURCE_SHA256}, received ${mundxChecksum}`);
  }
  const mundxSnapshot = parseMundxSnapshot(mundxRaw);
  const actualCounts = {
    senatorial: snapshot.senatorial.length,
    federal: snapshot.federal.length,
    state_assembly: snapshot.stateAssembly.length,
  };
  for (const level of Object.keys(EXPECTED_COUNTS) as ConstituencyLevel[]) {
    if (actualCounts[level] !== EXPECTED_COUNTS[level]) {
      throw new Error(`edonkast snapshot ${level} count mismatch: expected ${EXPECTED_COUNTS[level]}, received ${actualCounts[level]}`);
    }
  }
  if (mundxSnapshot.senatorial.length !== MUNDX_EXPECTED_COUNTS.senatorial
    || mundxSnapshot.federal.length !== MUNDX_EXPECTED_COUNTS.federal) {
    throw new Error('Mundx snapshot contest count mismatch');
  }

  const memberships = new Map<string, ReviewedBoundaryMember[]>();
  const mundxMembershipIds = new Set<string>();
  const diagnostics: string[] = [];
  buildSenate(snapshot.senatorial, mundxSnapshot.senatorial, records, states, memberships, mundxMembershipIds, diagnostics);
  buildWardLevel('federal', snapshot.federal, mundxSnapshot.federal, records, states, memberships, mundxMembershipIds, diagnostics);
  buildWardLevel('state_assembly', snapshot.stateAssembly, [], records, states, memberships, mundxMembershipIds, diagnostics);
  const accepted = { senatorial: 0, federal: 0, state_assembly: 0 };
  for (const record of records) if (memberships.has(record.id)) accepted[record.level] += 1;
  cached = {
    memberships,
    mundxMembershipIds,
    report: {
      source: {
        file: `src/data/${SOURCE_FILE}`,
        ...snapshot.source,
        sha256: checksum,
        expectedSha256: SOURCE_SHA256,
        expectedCounts: EXPECTED_COUNTS,
      },
      additionalSource: {
        file: `src/data/${MUNDX_SOURCE_FILE}`,
        ...mundxSnapshot.source,
        sha256: mundxChecksum,
        expectedSha256: MUNDX_SOURCE_SHA256,
        expectedCounts: MUNDX_EXPECTED_COUNTS,
      },
      accepted,
      rejected: {
        senatorial: records.filter(record => record.level === 'senatorial').length - accepted.senatorial,
        federal: records.filter(record => record.level === 'federal').length - accepted.federal,
        state_assembly: records.filter(record => record.level === 'state_assembly').length - accepted.state_assembly,
      },
      diagnostics,
    },
  };
  return cached;
}