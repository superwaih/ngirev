import { describe, expect, it } from 'vitest';
import { buildCollation, compareRecord, unconnectedComparison, type ComparisonRecord, type PublicSheet } from './irev-comparison';

const sheet = (votes: PublicSheet['votes'] = { APC: 30, ADC: 20 }): PublicSheet => ({
  votes, registered: 200, accredited: 55, rejected: 5, validVotes: 50, totalVotesCast: 55,
  publicSheetUrl: null, retrievedAt: '2026-10-07T12:00:00Z', provenance: 'Test only',
});
const record = (overrides: Partial<ComparisonRecord> = {}): ComparisonRecord => ({
  id: 'test', puCode: '29-01-01-001', puName: 'Test fixture', state: 'Osun', lga: 'Test', ward: 'Test',
  checkedAt: '2026-10-07T12:00:00Z', irev: sheet(), eyewitness: sheet(), ...overrides,
});

describe('public EC8A comparisons', () => {
  it('requires exact figures', () => {
    expect(compareRecord(record()).status).toBe('matched');
    const result = compareRecord(record({ eyewitness: sheet({ APC: 31, ADC: 20 }) }));
    expect(result.status).toBe('discrepancy');
    expect(result.differences.find(d => d.field === 'APC')?.difference).toBe(1);
  });
  it('does not treat missing party figures as zero', () => {
    const result = compareRecord(record({ eyewitness: sheet({ APC: 30 }) }));
    expect(result.status).toBe('unreadable');
    expect(result.differences.find(d => d.field === 'ADC')?.difference).toBeNull();
  });
  it('does not match unreadable totals or empty party lists', () => {
    expect(compareRecord(record({ eyewitness: { ...sheet(), rejected: null } })).status).toBe('unreadable');
    expect(compareRecord(record({ irev: sheet({}), eyewitness: sheet({}) })).status).toBe('unreadable');
  });
  it('preserves known differences alongside unreadable figures', () => {
    expect(compareRecord(record({ eyewitness: sheet({ APC: 31, ADC: null }) })).status).toBe('discrepancy');
  });
  it('distinguishes missing sources and unchecked records', () => {
    expect(compareRecord(record({ irev: null })).status).toBe('irev-missing');
    expect(compareRecord(record({ eyewitness: null })).status).toBe('eyewitness-missing');
    expect(compareRecord(record({ checkedAt: null })).status).toBe('not-checked');
    expect(compareRecord(record({ irev: null, eyewitness: null })).status).toBe('not-checked');
  });
  it('does not accept negative, fractional or non-finite values', () => {
    for (const value of [-1, 1.5, NaN, Infinity]) {
      expect(compareRecord(record({ eyewitness: sheet({ APC: value, ADC: 20 }) })).status).toBe('unreadable');
    }
  });
  it('keeps re-collations separate and exposes partial coverage', () => {
    const rows = [record(), record({ id: 'second', irev: null, eyewitness: sheet({ APC: 5, ADC: null }) })];
    expect(buildCollation(rows, 'irev')).toMatchObject({ sheetCount: 1, pairedCount: 1, partyTotals: { APC: 30, ADC: 20 } });
    expect(buildCollation(rows, 'eyewitness')).toMatchObject({ sheetCount: 2, pairedCount: 1, partyTotals: { APC: 35, ADC: 20 }, partyReadCounts: { APC: 2, ADC: 1 } });
    expect(buildCollation([], 'irev')).toBeNull();
  });
  it('publishes no invented records, evidence or timestamps before connection', () => {
    const response = unconnectedComparison();
    expect(response.records).toEqual([]);
    expect(response.retrievedAt).toBeNull();
    expect(Object.values(response.sources).every(s => s.status === 'not-connected')).toBe(true);
  });
});
