import { compareRecord, type ComparisonRecord, type ComparisonStatus } from './irev-comparison';

/** Count each PU once. Expected coverage must come from the election's registry, not a partial feed. */
export function comparisonStats(records: ComparisonRecord[], expected: number | null) {
  const counts: Record<ComparisonStatus, number> = {
    matched: 0, discrepancy: 0, 'irev-missing': 0,
    'eyewitness-missing': 0, unreadable: 0, 'not-checked': 0,
  };
  const unique = new Map(records.map(record => [record.puCode, record]));
  for (const record of unique.values()) counts[compareRecord(record).status]++;
  // Unrepresented registry PUs have not yet been checked.
  const denominator = expected !== null && Number.isSafeInteger(expected) && expected >= unique.size ? expected : null;
  if (denominator !== null) counts['not-checked'] += denominator - unique.size;
  const percentages = Object.fromEntries(Object.entries(counts).map(([key, value]) =>
    [key, denominator === null || denominator === 0 ? null : value / denominator * 100],
  )) as Record<ComparisonStatus, number | null>;
  return { expected: denominator, loaded: unique.size, counts, percentages };
}
