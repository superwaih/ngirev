import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { PoolClient } from 'pg';
import geo from '@/data/donationsGeo.json';
import {
  constituencyLevelForElectionType,
  getConstituency,
  type ElectionConstituencyType,
} from './constituencies';
import {
  constituencyPollingUnits,
  getConstituencyMembership,
} from './constituencyMembership';

interface GeoWard {
  i: string;
  n: string;
  p: number;
  v: number;
}

interface GeoLga {
  i: string;
  n: string;
  p: number;
  v: number;
  w: number;
  wards: GeoWard[];
}

interface GeoState {
  i: string;
  n: string;
  p: number;
  v: number;
  w: number;
  l: number;
  lgas: GeoLga[];
}

interface GeoRegister {
  meta: {
    states: number;
    lgas: number;
    wards: number;
    pus: number;
    voters: number;
    source: string;
  };
  states: GeoState[];
}

type PuFile = Record<string, [string, string, number][]>;

export type ElectionCoverageSelection =
  | { mode: 'state'; state: string }
  | { mode: 'national' }
  | { mode: 'constituency'; constituencyId: string };

export interface ElectionCoverageOption {
  id: string;
  name: string;
  pollingUnitCount: number;
  registeredVoters: number;
}

export interface ElectionCoverageCatalog {
  source: string;
  national: {
    name: 'National';
    stateCount: number;
    pollingUnitCount: number;
    registeredVoters: number;
  };
  states: ElectionCoverageOption[];
}

const GEO = geo as unknown as GeoRegister;
const ELECTION_TYPES = new Set([
  'Presidential',
  'Governorship',
  'Senatorial',
  'House of Reps',
  'State Assembly',
  'LG Chairmanship',
]);
const NATIONAL_TYPES = new Set(['Presidential']);
const CONSTITUENCY_TYPES = new Set([
  'Senatorial',
  'House of Reps',
  'State Assembly',
]);
const puCache = new Map<string, PuFile>();

function titleCase(value: string): string {
  return value
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b([a-z])/g, match => match.toUpperCase())
    .replace(/'([a-z])/g, (_match, letter: string) => `'${letter.toUpperCase()}`);
}

function displayStateName(state: GeoState): string {
  return state.n.toUpperCase() === 'FCT' ? 'FCT - Abuja' : titleCase(state.n);
}

function normalizeStateName(value: string): string {
  const normalized = value.trim().replace(/\s+/g, ' ').toUpperCase();
  if (['FCT', 'FCT - ABUJA', 'ABUJA', 'FEDERAL CAPITAL TERRITORY'].includes(normalized)) {
    return 'FCT';
  }
  return normalized;
}

function findState(value: string): GeoState | undefined {
  const normalized = normalizeStateName(value);
  return GEO.states.find(state => normalizeStateName(state.n) === normalized);
}

function loadStatePus(stateId: string): PuFile {
  const cached = puCache.get(stateId);
  if (cached) return cached;
  const file = join(process.cwd(), 'src', 'data', 'pus', `${stateId}.json`);
  const parsed = JSON.parse(readFileSync(file, 'utf8')) as PuFile;
  puCache.set(stateId, parsed);
  return parsed;
}

function pad(value: string | number, length: number): string {
  return String(value).padStart(length, '0');
}

export function electionUsesNationalCoverage(type: string): boolean {
  return NATIONAL_TYPES.has(type);
}

export function electionUsesConstituencyCoverage(type: string): type is ElectionConstituencyType {
  return CONSTITUENCY_TYPES.has(type);
}

export function isSupportedElectionType(type: string): boolean {
  return ELECTION_TYPES.has(type);
}

export function getElectionCoverageCatalog(): ElectionCoverageCatalog {
  return {
    source: GEO.meta.source,
    national: {
      name: 'National',
      stateCount: GEO.meta.states,
      pollingUnitCount: GEO.meta.pus,
      registeredVoters: GEO.meta.voters,
    },
    states: GEO.states.map(state => ({
      id: state.i,
      name: displayStateName(state),
      pollingUnitCount: state.p,
      registeredVoters: state.v,
    })),
  };
}

export function parseElectionCoverageSelection(
  raw: unknown,
): ElectionCoverageSelection | null {
  if (raw === undefined || raw === null) return null;
  if (!raw || typeof raw !== 'object') {
    throw new Error('Polling-unit coverage must be a State or National selection');
  }
  const record = raw as Record<string, unknown>;
  if (record.mode === 'national') return { mode: 'national' };
  if (record.mode === 'constituency') {
    const constituencyId = String(record.constituencyId ?? record.constituency_id ?? '').trim();
    if (!constituencyId || !getConstituency(constituencyId)) {
      throw new Error('Select a valid official INEC constituency');
    }
    return { mode: 'constituency', constituencyId };
  }
  if (record.mode === 'state') {
    const state = String(record.state ?? '').trim();
    if (!state || !findState(state)) {
      throw new Error('Select a valid state for polling-unit coverage');
    }
    return { mode: 'state', state: displayStateName(findState(state)!) };
  }
  throw new Error('Polling-unit coverage must be a State, National or Constituency selection');
}

export function validateElectionCoverage(
  type: string,
  state: string,
  coverage: ElectionCoverageSelection,
): ElectionCoverageSelection {
  if (electionUsesNationalCoverage(type)) {
    if (state !== 'National' || coverage.mode !== 'national') {
      throw new Error(`${type} elections require National polling-unit coverage`);
    }
    return coverage;
  }

  if (electionUsesConstituencyCoverage(type)) {
    if (state === 'National' || coverage.mode !== 'constituency') {
      throw new Error(`${type} elections require one official INEC constituency`);
    }
    const constituency = getConstituency(coverage.constituencyId);
    if (!constituency) throw new Error('Official INEC constituency was not found');
    if (constituencyLevelForElectionType(type) !== constituency.level) {
      throw new Error('Election type and constituency level must match');
    }
    const electionState = findState(state);
    const constituencyState = findState(constituency.state);
    if (!electionState || !constituencyState || electionState.i !== constituencyState.i) {
      throw new Error('Election state and constituency state must match');
    }
    const membership = getConstituencyMembership(constituency.id);
    if (membership.status !== 'resolved') {
      throw new Error(`INEC constituency membership is unresolved: ${membership.reason}`);
    }
    return coverage;
  }

  if (state === 'National' || coverage.mode !== 'state') {
    throw new Error(`${type} elections require polling-unit coverage for one state`);
  }
  const electionState = findState(state);
  const coverageState = findState(coverage.state);
  if (!electionState || !coverageState || electionState.i !== coverageState.i) {
    throw new Error('Election state and polling-unit coverage state must match');
  }
  return { mode: 'state', state: displayStateName(electionState) };
}

export function pollingUnitCountForCoverage(
  coverage: ElectionCoverageSelection,
): number {
  if (coverage.mode === 'national') return GEO.meta.pus;
  if (coverage.mode === 'constituency') {
    const membership = getConstituencyMembership(coverage.constituencyId);
    if (membership.status !== 'resolved' || membership.pollingUnitCount === null) {
      throw new Error(membership.reason ?? 'Constituency polling-unit coverage is unresolved');
    }
    return membership.pollingUnitCount;
  }
  const state = findState(coverage.state);
  if (!state) throw new Error('Polling-unit coverage state was not found');
  return state.p;
}

interface PollingUnitInsert {
  pu_code: string;
  name: string;
  ward: string;
  lga: string;
  state: string;
  registered_voters: number;
}

function selectedStates(coverage: ElectionCoverageSelection): GeoState[] {
  if (coverage.mode === 'national') return GEO.states;
  if (coverage.mode === 'constituency') {
    const constituency = getConstituency(coverage.constituencyId);
    const state = constituency ? findState(constituency.state) : undefined;
    if (!state) throw new Error('Constituency state was not found');
    return [state];
  }
  const state = findState(coverage.state);
  if (!state) throw new Error('Polling-unit coverage state was not found');
  return [state];
}

function constituencyPollingUnitInserts(constituencyId: string): PollingUnitInsert[] {
  const constituency = getConstituency(constituencyId);
  if (!constituency) throw new Error('Official INEC constituency was not found');
  const state = findState(constituency.state);
  if (!state) throw new Error('Constituency state was not found');
  const stateName = displayStateName(state);
  return constituencyPollingUnits(constituencyId).map(unit => {
    const lga = state.lgas.find(item => item.i === unit.lgaId);
    const ward = lga?.wards.find(item => item.i === unit.wardId);
    if (!lga || !ward) throw new Error('Constituency membership contains an unknown LGA or ward');
    return {
      pu_code: `${pad(unit.stateId, 2)}-${pad(unit.lgaId, 2)}-${pad(unit.wardId, 2)}-${pad(unit.puId, 3)}`,
      name: titleCase(unit.name),
      ward: titleCase(ward.n),
      lga: titleCase(lga.n),
      state: stateName,
      registered_voters: unit.registeredVoters,
    };
  });
}

function statePollingUnits(state: GeoState): PollingUnitInsert[] {
  const puFile = loadStatePus(state.i);
  const stateName = displayStateName(state);
  const units: PollingUnitInsert[] = [];

  for (const lga of state.lgas) {
    for (const ward of lga.wards) {
      const wardUnits = puFile[`${lga.i}-${ward.i}`] ?? [];
      for (const [puId, name, registeredVoters] of wardUnits) {
        units.push({
          pu_code: `${pad(state.i, 2)}-${pad(lga.i, 2)}-${pad(ward.i, 2)}-${pad(puId, 3)}`,
          name: titleCase(name),
          ward: titleCase(ward.n),
          lga: titleCase(lga.n),
          state: stateName,
          registered_voters: Number(registeredVoters) || 0,
        });
      }
    }
  }
  return units;
}

export async function populateElectionPollingUnits(
  client: PoolClient,
  electionId: string,
  coverage: ElectionCoverageSelection,
): Promise<number> {
  const expectedCount = pollingUnitCountForCoverage(coverage);
  let insertedCount = 0;

  const batches = coverage.mode === 'constituency'
    ? [constituencyPollingUnitInserts(coverage.constituencyId)]
    : selectedStates(coverage).map(statePollingUnits);
  for (const units of batches) {
    for (let offset = 0; offset < units.length; offset += 5_000) {
      const chunk = units.slice(offset, offset + 5_000);
      const inserted = await client.query(
        `INSERT INTO tr_polling_units
           (election_id, pu_code, name, ward, lga, state, registered_voters)
         SELECT $1, item.pu_code, item.name, item.ward, item.lga,
                item.state, item.registered_voters
         FROM jsonb_to_recordset($2::jsonb) AS item(
           pu_code TEXT,
           name TEXT,
           ward TEXT,
           lga TEXT,
           state TEXT,
           registered_voters INTEGER
         )`,
        [electionId, JSON.stringify(chunk)],
      );
      insertedCount += inserted.rowCount ?? 0;
    }
  }

  if (insertedCount !== expectedCount) {
    throw new Error(
      `Polling-unit register count mismatch: expected ${expectedCount}, inserted ${insertedCount}`,
    );
  }
  return insertedCount;
}