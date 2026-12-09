import { describe, it, expect } from 'vitest';
import { presidentialDemo as makeDemo } from '@/data/irevComparisonDemo';
import { buildMapMetrics, metricAppearance, statuses } from './irev-map-metrics';
import type { GeographyResponse } from './irev-geography-types';
const presidentialDemo = makeDemo().records;

const geography: GeographyResponse = {
  level: 'states', selection: {}, items: [
    { id: 'lagos', name: 'Lagos', expected: 13000, boundaryAvailable: true },
    { id: 'abia', name: 'Abia', expected: 4000, boundaryAvailable: true },
  ], boundaries: { type: 'FeatureCollection', features: [] }, bbox: null, breadcrumbs: [], totalExpected: 17000, source: 'test',
};
describe('evidence map metrics', () => {
  it('counts all six statuses and distinguishes unknown areas from zero', () => {
    const result = buildMapMetrics(geography, presidentialDemo, true);
    expect(result.byItem.lagos).toEqual({
      matched: 2, discrepancy: 2, 'irev-missing': 1, 'eyewitness-missing': 1, unreadable: 1, 'not-checked': 1,
    });
    expect(result.byItem.abia).toBeNull();
    expect(statuses.reduce((sum, status) => sum + result.totals[status], 0)).toBe(48);
    expect(metricAppearance('not-checked', null, 4000).value).toBeNull();
  });
  it('does not count duplicated polling units twice', () => {
    expect(buildMapMetrics(geography, [...presidentialDemo, ...presidentialDemo], true).loaded).toBe(48);
  });
  it('uses the same latest evidence for tooltip records and metric totals', () => {
    const older = { ...presidentialDemo[0], checkedAt: '2026-01-01T00:00:00Z' };
    const newer = { ...older, checkedAt: '2026-02-01T00:00:00Z', eyewitness: null };
    const result = buildMapMetrics(geography, [newer, older], false);
    expect(result.recordsByItem.lagos).toEqual([newer]);
    expect(result.scopedRecords).toEqual([newer]);
    expect(result.byItem.lagos?.['eyewitness-missing']).toBe(1);
    expect(result.recordsByItem.abia).toEqual([]);
  });
  it('groups LGA evidence within its state but never puts fictional wards on real geography', () => {
    const row = presidentialDemo[0];
    const area = { ...geography, level: 'lgas' as const, selection: { state: row.state },
      items: [{ id: 'lga', name: row.lga, expected: 100, boundaryAvailable: true }] };
    expect(buildMapMetrics(area, presidentialDemo, true).byItem.lga).not.toBeNull();
    const ward = { ...area, level: 'wards' as const, selection: { state: row.state, lga: row.lga },
      items: [{ id: 'ward', name: row.ward, expected: 100, boundaryAvailable: true }] };
    expect(buildMapMetrics(ward, presidentialDemo, true).byItem.ward).toBeNull();
    expect(buildMapMetrics(ward, presidentialDemo, true).recordsByItem.ward).toEqual([]);
    const elsewhere = { ...row, puCode: 'elsewhere', state: 'Elsewhere' };
    expect(buildMapMetrics(ward, [row, elsewhere], false).recordsByItem.ward).toEqual([row]);
  });
  it('links live polling units by exact PU code, not a similar name', () => {
    const row = { ...presidentialDemo[0], puCode: 'real-pu' };
    const area = { ...geography, level: 'pus' as const,
      items: [{ id: 'real-pu', name: row.puName, expected: 1, boundaryAvailable: true },
        { id: 'other', name: row.puName, expected: 1, boundaryAvailable: true }] };
    const result = buildMapMetrics(area, [row], false);
    expect(result.loaded).toBe(1);
    expect(result.byItem['real-pu']).not.toBeNull();
    expect(result.byItem.other).toBeNull();
    expect(buildMapMetrics(area, [row], true).byItem['real-pu']).toBeNull();
    expect(result.recordsByItem['real-pu']).toEqual([row]);
    expect(result.recordsByItem.other).toEqual([]);
    expect(buildMapMetrics(area, [row], true).recordsByItem['real-pu']).toEqual([]);
  });
});
