import { describe, expect, it, vi, beforeEach } from 'vitest';
import { aggregateElectionArea, areaDemographics, indexElectionRecords, readElectionNumber } from './election-map-aggregate';
import type { EradRecord } from '@/data/ekitiLive';

const upstream = vi.hoisted(() => ({ records: [] as unknown[] | null, ledger: [] as unknown[] | null }));
vi.mock('@/data/osunLedgerServer', () => ({
  fetchJsonArray: vi.fn(async (url: string) => url.includes('verified') ? upstream.records : upstream.ledger),
}));
vi.mock('@/data/osunResultsServer', () => ({ fetchOsunRecords: vi.fn(async () => upstream.records) }));
import { getElectionMap } from './election-map';
import { GET } from '@/app/api/election-map/route';

const units = [
  { id: '13-01-01-001', name: 'First unit', wardId: '13-01-01' },
  { id: '13-01-01-002', name: 'Second unit', wardId: '13-01-01' },
  { id: '13-01-02-001', name: 'Third unit', wardId: '13-01-02' },
];
const rows: EradRecord[] = [
  { pu_delimiter: units[0].id, apc: '10', pdp: '5', voters_on_register: '50' },
  { pu_delimiter: units[1].id, apc: '2', pdp: '8', accredited_voters: '20', voters_on_register: '100' },
];
const compute = (id: string, records = rows) => aggregateElectionArea({
  election: 'ekiti-2026', id, name: 'Unknown ward', units, records: indexElectionRecords('ekiti-2026', records),
  sheets: { [units[0].id]: 'https://example.org/ec8a.pdf' },
});

describe('election map evidence integrity', () => {
  beforeEach(() => { upstream.records = rows; upstream.ledger = []; });
  it('preserves unknown values and real zero without coercing bad inputs', () => {
    for (const input of [undefined, null, '', ' ', '-3', 'unreadable', '12 voters', '3.4', NaN]) expect(readElectionNumber(input)).toBeNull();
    expect(readElectionNumber('0')).toBe(0);
    expect(readElectionNumber('1,200')).toBe(1200);
  });
  it('dedupes exact PU codes last-write wins and isolates election/state', () => {
    const indexed = indexElectionRecords('ekiti-2026', [...rows,
      { pu_delimiter: units[0].id, apc: '11' },
      { pu_delimiter: '29-01-01-001', apc: '999' },
      { pu_delimiter: '13-01-01-004', state: 'OSUN', apc: '999' },
    ]);
    expect(indexed.size).toBe(2);
    expect(indexed.get(units[0].id)?.apc).toBe('11');
  });
  it('rolls up exact units and uses paired turnout denominators only', () => {
    const lga = compute('13-01');
    const wards = [compute('13-01-01'), compute('13-01-02')];
    expect(lga.expected).toBe(3);
    expect(lga.reported).toBe(2);
    expect(lga.validVotes).toBe(25);
    expect(lga.leader).toBe('PDP');
    expect(lga.turnout).toBe(20);
    expect(lga.turnoutRegistered).toBe(100); // not 150 from mixed-readable sheets
    expect(lga.turnoutPus).toBe(1);
    expect(lga.validVotes).toBe(wards.reduce((n, a) => n + (a.validVotes ?? 0), 0));
    expect(lga.sheets).toBe(wards.reduce((n, a) => n + a.sheets, 0));
    expect(lga.incidents.count).toBe(wards.reduce((n, a) => n + (a.incidents.count ?? 0), 0));
  });
  it('does not infer zero or a leader from absent data, and preserves ties', () => {
    const missing = compute(units[2].id);
    expect(missing.validVotes).toBeNull();
    expect(missing.turnout).toBeNull();
    expect(missing.leader).toBeNull();
    const tied = compute(units[0].id, [{ pu_delimiter: units[0].id, apc: '9', pdp: '9' }]);
    expect(tied.tied).toBe(true);
    expect(tied.leader).toBeNull();
  });
  it('does not clamp inconsistent above-100% turnout or infer unknown ward demographics', () => {
    const inconsistent = compute(units[0].id, [{ pu_delimiter: units[0].id, accredited_voters: '120', voters_on_register: '100' }]);
    expect(inconsistent.turnout).toBe(120);
    expect(areaDemographics('ekiti-2026', '13-01-99', 'Unmatched name').registered).toBeNull();
    expect(areaDemographics('ekiti-2026', '13-01-01', "ADO 'A' IDOFIN").registered).toBe(8351);
    expect(areaDemographics('osun-2026', '29-01-01-001', 'PU').registered).toBeNull();
  });
  it('separates simulated incidents from unavailable Osun reports', () => {
    expect(compute('13-01').incidents.simulated).toBe(true);
    const osun = aggregateElectionArea({ election: 'osun-2026', id: '29-01', name: 'LGA', units: [], records: new Map(), sheets: {} });
    expect(osun.incidents.count).toBeNull();
    expect(osun.incidents.simulated).toBe(false);
  });
  it('serves the real state→LGA→ward→PU tree with reconciled totals', async () => {
    const root = await getElectionMap('ekiti-2026', {});
    expect(root.geography.items).toHaveLength(1);
    expect(root.scope.expected).toBe(2445);
    const state = root.geography.items[0].id;
    const lgas = await getElectionMap('ekiti-2026', { state });
    expect(lgas.geography.items).toHaveLength(16);
    expect(Object.values(lgas.areas).reduce((n, a) => n + a.expected, 0)).toBe(root.scope.expected);
    const wards = await getElectionMap('ekiti-2026', { state, lga: '13-01' });
    const pus = await getElectionMap('ekiti-2026', { state, lga: '13-01', ward: '13-01-01' });
    expect(Object.values(wards.areas).reduce((n, a) => n + (a.validVotes ?? 0), 0)).toBe(lgas.areas['13-01'].validVotes);
    expect(pus.areas[units[0].id].votes).toEqual({ APC: 10, PDP: 5 });
    expect(pus.geography.items.every(pu => pu.id.startsWith('13-01-01-'))).toBe(true);
    expect(pus.scope.expected).toBe(pus.geography.items.length);
  });
  it('marks feed failures unavailable instead of claiming zero results/sheets', async () => {
    upstream.records = null; upstream.ledger = null;
    const response = await getElectionMap('ekiti-2026', {});
    expect(response.sources.resultsAvailable).toBe(false);
    expect(response.sources.sheetsAvailable).toBe(false);
    expect(response.scope.validVotes).toBeNull();
    expect(response.scope.turnout).toBeNull();
  });
  it('rejects unsupported elections, cross-state navigation and path traversal', async () => {
    expect((await GET(new Request('https://test/api/election-map?election=wrong'))).status).toBe(400);
    expect((await GET(new Request('https://test/api/election-map?election=ekiti-2026&state=../../etc'))).status).toBe(400);
    const ekiti = await getElectionMap('ekiti-2026', {});
    await expect(getElectionMap('osun-2026', { state: ekiti.geography.items[0].id })).rejects.toThrow('does not belong');
    expect((await getElectionMap('osun-2026', {})).scope.expected).toBe(3763);
  });
});
