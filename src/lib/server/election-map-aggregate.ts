import type { EradRecord } from '@/data/ekitiLive';
import { EKITI_ANALYTICS_LGAS, type LgaAnalytics } from '@/data/ekitiAnalytics';
import { OSUN_ANALYTICS_LGAS } from '@/data/osunAnalytics';
import { INCIDENT_META, puIncidentCategories } from '@/data/ekitiIncidents';
import type { ElectionMapArea, MapElection } from '../election-map-types';

export type ElectionMapPu = { id: string; name: string; wardId: string };
const parties = 'A AA AAC ADC ADP APC APGA APM APP BP LP NNPP NRM PDP PRP SDP YPP ZLP'.split(' ');
export const electionInfo = {
  'ekiti-2026': { state: 'Ekiti', prefix: '13', label: 'Ekiti 2026 Governorship', demographics: EKITI_ANALYTICS_LGAS, asOf: '2026-06-21' },
  'osun-2026': { state: 'Osun', prefix: '29', label: 'Osun 2026 Governorship', demographics: OSUN_ANALYTICS_LGAS, asOf: '2026-08-12' },
} satisfies Record<MapElection, { state: string; prefix: string; label: string; demographics: LgaAnalytics[]; asOf: string }>;

/** Blank, malformed, negative and unreadable values are not zero. */
export function readElectionNumber(value: unknown): number | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const text = String(value).trim().replace(/,/g, '');
  if (!/^\d+(?:\.0+)?$/.test(text)) return null;
  const n = Number(text);
  return Number.isSafeInteger(n) ? n : null;
}
export function indexElectionRecords(election: MapElection, records: EradRecord[]) {
  const info = electionInfo[election];
  const indexed = new Map<string, EradRecord>();
  for (const row of records) {
    if (!row || typeof row !== 'object') continue;
    const code = row.pu_delimiter;
    if (!code || !new RegExp(`^${info.prefix}-\\d{2}-\\d{2}-\\d{3}$`).test(code)) continue;
    if (row.state && ![info.state.toUpperCase(), `${info.state.toUpperCase()} STATE`].includes(row.state.trim().toUpperCase())) continue;
    indexed.set(code, row); // verified rows follow AI rows in the existing source
  }
  return indexed;
}
const normal = (name: string) => name.toUpperCase().replace(/[^A-Z0-9]/g, '');
export function areaDemographics(election: MapElection, id: string, name: string, record?: EradRecord, registeredFallback?: number): ElectionMapArea['demographics'] {
  const info = electionInfo[election];
  const out: ElectionMapArea['demographics'] = {
    registered: null, female: null, male: null, pwd: null, youth: null, middle: null, older: null,
    source: `Published demographic snapshot ${info.asOf}. No demographic estimates are assigned to smaller areas.`,
  };
  if (id.split('-').length === 4) {
    out.registered = readElectionNumber(record?.voters_on_register) ?? registeredFallback ?? null;
    out.source = readElectionNumber(record?.voters_on_register) != null
      ? 'Registered voters read from the result sheet; no per-PU demographic breakdown.'
      : registeredFallback != null ? 'INEC Ekiti PU registry; no per-PU demographic breakdown.' : 'No election-specific PU register or demographic breakdown is available.';
    return out;
  }
  const lgaCode = id.startsWith('s-') ? null : Number(id.split('-')[1]);
  const lgas = lgaCode == null ? info.demographics : info.demographics.filter(lga => lga.code === lgaCode);
  if (!lgas.length) return out;
  if (!id.startsWith('s-') && id.split('-').length === 3) {
    // Never infer electoral ward identity from an array position or approximate spelling.
    const wards = lgas[0].wardBreakdown.filter(ward => normal(ward.name) === normal(name));
    if (wards.length === 1) out.registered = wards[0].registered;
    out.source += wards.length === 1 ? ' Exact-name ward register match; gender/age breakdown unavailable at this level.' : ' No unambiguous ward-name match.';
    return out;
  }
  const sum = (select: (lga: LgaAnalytics) => number) => lgas.reduce((n, lga) => n + select(lga), 0);
  return { ...out, registered: sum(lga => lga.registered), female: sum(lga => lga.female), male: sum(lga => lga.male),
    pwd: sum(lga => lga.pwd), youth: sum(lga => lga.age.youth), middle: sum(lga => lga.age.mid), older: sum(lga => lga.age.old) };
}

export function aggregateElectionArea(input: {
  election: MapElection; id: string; name: string; units: ElectionMapPu[];
  records: Map<string, EradRecord>; sheets: Record<string, string>; registry?: Map<string, number>;
}): ElectionMapArea {
  const { election, id, name, records, sheets, registry } = input;
  const units = input.units.filter(pu => id.startsWith('s-') || pu.id === id || pu.id.startsWith(`${id}-`));
  const result: ElectionMapArea = {
    expected: units.length, reported: 0, votes: {}, validVotes: null, leader: null, tied: false,
    accredited: null, accreditedPus: 0, turnout: null, turnoutAccredited: 0, turnoutRegistered: 0, turnoutPus: 0,
    sheets: 0, sheetUrl: units.length === 1 && id === units[0].id ? sheets[id] ?? null : null,
    demographics: areaDemographics(election, id, name, records.get(id), registry?.get(id)),
    incidents: election === 'ekiti-2026'
      ? { count: 0, categories: {}, simulated: true, note: 'SIMULATED incident distribution from the existing Ekiti demonstration. These are not verified local reports.' }
      : { count: null, categories: {}, simulated: false, note: 'No geographically linked incident feed is available for Osun. Unknown does not mean no incidents.' },
  };
  for (const pu of units) {
    if (sheets[pu.id]) result.sheets++;
    if (election === 'ekiti-2026') {
      for (const category of puIncidentCategories(pu.id)) {
        result.incidents.count!++;
        const label = INCIDENT_META[category].label;
        result.incidents.categories[label] = (result.incidents.categories[label] ?? 0) + 1;
      }
    }
    const record = records.get(pu.id);
    if (!record) continue;
    const votes = parties.flatMap(party => {
      const n = readElectionNumber(record[party.toLowerCase()]);
      return n == null ? [] : [[party, n] as const];
    });
    const valid = readElectionNumber(record.total_valid_votes) ?? (votes.length ? votes.reduce((sum, [, n]) => sum + n, 0) : null);
    if (valid != null || votes.length) result.reported++;
    if (valid != null) result.validVotes = (result.validVotes ?? 0) + valid;
    for (const [party, n] of votes) result.votes[party] = (result.votes[party] ?? 0) + n;
    const accredited = readElectionNumber(record.accredited_voters);
    const registered = readElectionNumber(record.voters_on_register);
    if (accredited != null) {
      result.accredited = (result.accredited ?? 0) + accredited;
      result.accreditedPus++;
      // Pair the numerator and denominator on the SAME sheet. Never divide a
      // partial numerator by a different modelled or historical register.
      if (registered != null && registered > 0) {
        result.turnoutAccredited += accredited;
        result.turnoutRegistered += registered;
        result.turnoutPus++;
      }
    }
  }
  if (result.turnoutRegistered > 0) result.turnout = result.turnoutAccredited / result.turnoutRegistered * 100;
  const sorted = Object.entries(result.votes).sort((a, b) => b[1] - a[1]);
  if (sorted[0]?.[1] > 0) {
    result.tied = sorted.length > 1 && sorted[0][1] === sorted[1][1];
    result.leader = result.tied ? null : sorted[0][0];
  }
  return result;
}
