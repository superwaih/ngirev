import { compareRecord, type ComparisonRecord, type ComparisonStatus } from './irev-comparison';
import type { GeographyResponse } from './irev-geography-types';

export type MapMetric = 'expected' | ComparisonStatus;
export const metricNames: Record<MapMetric, string> = {
  expected: 'Imported polling units expected', matched: 'Matched results', discrepancy: 'Discrepancies',
  'irev-missing': 'Missing on IReV', 'eyewitness-missing': 'Missing eyewitness results',
  unreadable: 'Unreadable fields', 'not-checked': 'Not yet checked',
};
export const metricColors: Record<MapMetric, string> = {
  expected: '#427caa', matched: '#16845b', discrepancy: '#e15454',
  'irev-missing': '#d79b22', 'eyewitness-missing': '#da793a', unreadable: '#9870cb', 'not-checked': '#399bdb',
};
export const statuses = Object.keys(metricNames).filter(key => key !== 'expected') as ComparisonStatus[];
export type MetricCounts = Record<ComparisonStatus, number>;
const normal = (s = '') => /^(fct|federal capital territory|abuja|federal capital territory \(fct\))$/i.test(s.trim())
  ? 'fct' : s.trim().toLowerCase().replace(/\s+/g, ' ');
const count = (rows: ComparisonRecord[]): MetricCounts => {
  const result = Object.fromEntries(statuses.map(status => [status, 0])) as MetricCounts;
  rows.forEach(row => result[compareRecord(row).status]++);
  return result;
};

/** Unknown coverage is not zero, missing evidence, or an unchecked record. */
export function buildMapMetrics(data: GeographyResponse | null, records: ComparisonRecord[], demo: boolean) {
  // Each polling unit contributes once; prefer its latest comparison.
  const unique = new Map<string, ComparisonRecord>();
  records.forEach(row => {
    const previous = unique.get(row.puCode);
    if (!previous || (row.checkedAt ?? '') >= (previous.checkedAt ?? '')) unique.set(row.puCode, row);
  });
  const rows = [...unique.values()];
  const inState = (row: ComparisonRecord) => normal(row.state) === normal(data?.selection.state);
  const inLga = (row: ComparisonRecord) => inState(row) && normal(row.lga) === normal(data?.selection.lga);
  const scoped = !data ? [] : data.level === 'states' ? rows :
    data.level === 'lgas' ? rows.filter(inState) :
      data.level === 'wards' ? rows.filter(inLga) :
        demo ? [] : rows.filter(row => data.items.some(item => item.id === row.puCode));
  const byItem: Record<string, MetricCounts | null> = {};
  const recordsByItem: Record<string, ComparisonRecord[]> = {};
  for (const item of data?.items ?? []) {
    // Fictional wards and PU IDs never acquire real geographic positions.
    const canLink = !(demo && (data?.level === 'wards' || data?.level === 'pus')) &&
      (data?.level === 'pus' || data?.items.filter(other => normal(other.name) === normal(item.name)).length === 1);
    const matches = !canLink ? [] : scoped.filter(row => data?.level === 'states' ? normal(row.state) === normal(item.name) :
      data?.level === 'lgas' ? normal(row.lga) === normal(item.name) :
        data?.level === 'wards' ? normal(row.ward) === normal(item.name) : row.puCode === item.id);
    byItem[item.id] = matches.length ? count(matches) : null;
    recordsByItem[item.id] = matches;
  }
  return { byItem, recordsByItem, scopedRecords: scoped, totals: count(scoped), loaded: scoped.length };
}

export function metricAppearance(metric: MapMetric, counts: MetricCounts | null | undefined, expected: number) {
  const value = metric === 'expected' ? expected : counts?.[metric] ?? null;
  return {
    value, text: value === null ? 'No linked comparison data' : `${value.toLocaleString('en-NG')} ${metricNames[metric]}`,
    color: value === null ? '#88919b' : metricColors[metric],
    opacity: value === null ? .12 : value === 0 ? .16 : .55,
  };
}
