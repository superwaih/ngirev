import { describe, it, expect } from 'vitest';
import { presidentialDemo } from '@/data/irevComparisonDemo';
import { compareRecord, buildCollation } from './irev-comparison';
import { renderDemoSheet } from './demo-ec8a-sheet';
import { GET } from '@/app/api/irev-comparison/demo-sheets/[id]/[source]/route';

describe('fictional presidential comparison', () => {
  it('has a deterministic four-level hierarchy with distinct PU identities', () => {
    const demo = presidentialDemo();
    expect(demo.mode).toBe('demo');
    expect(demo.records).toHaveLength(48);
    expect(new Set(demo.records.map(r => r.id)).size).toBe(48);
    expect(new Set(demo.records.map(r => r.state)).size).toBe(6);
    expect(presidentialDemo()).toEqual(demo);
  });
  it('includes all comparison scenarios and an exact 30-vote discrepancy', () => {
    const rows = presidentialDemo().records;
    expect(new Set(rows.map(r => compareRecord(r).status)).size).toBe(6);
    const first = compareRecord(rows[0]);
    expect(first.status).toBe('discrepancy');
    expect(first.differences.find(d => d.field === 'APC')?.difference).toBe(-30);
    expect(first.differences.find(d => d.field === 'LP')?.difference).toBe(30);
  });
  it('reconciles readable sheets and keeps parent rollups equal to child sums', () => {
    const rows = presidentialDemo().records;
    for (const source of ['irev', 'eyewitness'] as const) {
      for (const row of rows) {
        const sheet = row[source];
        if (!sheet || Object.values(sheet.votes).includes(null)) continue;
        expect(Object.values(sheet.votes).reduce<number>((a, b) => a + b!, 0)).toBe(sheet.validVotes);
        expect(sheet.validVotes! + sheet.rejected!).toBe(sheet.totalVotesCast);
      }
      const total = buildCollation(rows, source)!;
      for (const party of Object.keys(total.partyTotals)) {
        const sum = [...new Set(rows.map(r => r.state))].reduce((acc, state) =>
          acc + (buildCollation(rows.filter(r => r.state === state), source)?.partyTotals[party] ?? 0), 0);
        expect(sum).toBe(total.partyTotals[party]);
      }
    }
  });
  it('renders source-specific watermarked sheets from the same figures', () => {
    const row = presidentialDemo().records[0];
    const irev = renderDemoSheet(row, 'irev', row.irev!);
    const eyewitness = renderDemoSheet(row, 'eyewitness', row.eyewitness!);
    expect(irev).toContain('FICTIONAL DEMO');
    expect(irev).toContain('NOT AN INEC DOCUMENT');
    expect(irev).toContain('>120</text>');
    expect(eyewitness).toContain('>90</text>');
    expect(irev).not.toBe(eyewitness);
  });
  it('serves only known demo sheets and rejects missing or invalid sources', async () => {
    const request = new Request('http://localhost/test');
    const get = (id: string, source: string) => GET(request, { params: Promise.resolve({ id, source }) });
    expect((await get('demo-1-1-1-1', 'irev')).headers.get('content-type')).toContain('image/svg+xml');
    expect((await get('demo-1-1-1-1', 'private')).status).toBe(404);
    expect((await get('unknown', 'irev')).status).toBe(404);
    expect((await get(presidentialDemo().records[4].id, 'irev')).status).toBe(404);
  });
});
