import { describe, it, expect } from 'vitest';
import { presidentialDemo } from '@/data/irevComparisonDemo';
import map from '@/data/nigeriaStateMap.json';
import { comparisonStats } from './irev-comparison-stats';

describe('EC8A coverage statistics', () => {
  it('reconciles the nationwide demo expectation without inventing sheets', () => {
    const stats = comparisonStats(presidentialDemo().records, 176846);
    expect(stats.loaded).toBe(48);
    expect(stats.counts['not-checked']).toBe(176804);
    expect(Object.values(stats.counts).reduce((a, b) => a + b, 0)).toBe(176846);
  });
  it('partitions all 48 sample PUs without hiding incomplete cases', () => {
    const stats = comparisonStats(presidentialDemo().records, 48);
    expect(stats.counts).toEqual({ matched: 12, discrepancy: 12, 'irev-missing': 6,
      'eyewitness-missing': 6, unreadable: 6, 'not-checked': 6 });
    expect(Object.values(stats.counts).reduce((a, b) => a + b, 0)).toBe(48);
    expect(Object.values(stats.percentages).reduce<number>((a, b) => a + b!, 0)).toBe(100);
  });
  it('has exact state rollups', () => {
    const rows = presidentialDemo().records;
    for (const state of new Set(rows.map(r => r.state))) {
      const stats = comparisonStats(rows.filter(r => r.state === state), 8);
      expect(stats.expected).toBe(8);
      expect(stats.counts.discrepancy).toBe(2);
      expect(stats.percentages.matched).toBe(25);
    }
  });
  it('leaves denominator and percentages unknown without expected coverage', () => {
    const stats = comparisonStats([], null);
    expect(stats.expected).toBeNull();
    expect(Object.values(stats.percentages).every(p => p === null)).toBe(true);
  });
  it('counts unrepresented expected PUs as unchecked and deduplicates', () => {
    const row = presidentialDemo().records[0];
    const stats = comparisonStats([row, row], 10);
    expect(stats.loaded).toBe(1);
    expect(stats.counts.discrepancy).toBe(1);
    expect(stats.counts['not-checked']).toBe(9);
    expect(comparisonStats([row], 0).expected).toBeNull();
  });
  it('includes all 36 states plus FCT with coverage names matching demo', () => {
    expect(map.states).toHaveLength(37);
    expect(new Set(map.states.map(s => s.name)).size).toBe(37);
    for (const row of presidentialDemo().records) {
      expect(map.states.some(s => s.name === row.state)).toBe(true);
    }
    expect(map.states.every(s => s.d.startsWith('M'))).toBe(true);
  });
});
