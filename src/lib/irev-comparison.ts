/** Public-only comparison contract. Never include reporter identity or private evidence URLs. */
export type PublicSheet = {
  votes: Record<string, number | null>;
  registered: number | null;
  accredited: number | null;
  validVotes: number | null;
  rejected: number | null;
  totalVotesCast: number | null;
  publicSheetUrl: string | null;
  retrievedAt: string;
  provenance: string;
};

export type ComparisonRecord = {
  id: string;
  puCode: string;
  puName: string;
  state: string;
  lga: string;
  ward: string;
  irev: PublicSheet | null;
  eyewitness: PublicSheet | null;
  checkedAt: string | null;
};

export type ComparisonStatus = 'matched' | 'discrepancy' | 'irev-missing' | 'eyewitness-missing' | 'unreadable' | 'not-checked';
export type Difference = { field: string; irev: number | null; eyewitness: number | null; difference: number | null };
export type ComparisonResponse = {
  mode?: 'demo' | 'live';
  election: { id: string; label: string };
  sources: Record<'irev' | 'eyewitness', { status: 'not-connected' | 'demo'; label: string; detail: string }>;
  retrievedAt: null;
  records: ComparisonRecord[];
};

const fields = ['registered', 'accredited', 'validVotes', 'rejected', 'totalVotesCast'] as const;
const readable = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

export function compareRecord(record: ComparisonRecord): { status: ComparisonStatus; differences: Difference[] } {
  const { irev, eyewitness } = record;
  if (!record.checkedAt || (!irev && !eyewitness)) return { status: 'not-checked', differences: [] };
  if (!irev) return { status: 'irev-missing', differences: [] };
  if (!eyewitness) return { status: 'eyewitness-missing', differences: [] };
  const row = (field: string, a: unknown, b: unknown): Difference => ({
    field, irev: readable(a) ? a : null, eyewitness: readable(b) ? b : null,
    difference: readable(a) && readable(b) ? b - a : null,
  });
  const parties = [...new Set([...Object.keys(irev.votes), ...Object.keys(eyewitness.votes)])].sort();
  const differences = [
    ...parties.map(party => row(party, irev.votes[party], eyewitness.votes[party])),
    ...fields.map(field => row(field, irev[field], eyewitness[field])),
  ];
  // A proven difference remains a discrepancy even when another box is unreadable.
  const status = differences.some(d => d.difference !== null && d.difference !== 0) ? 'discrepancy'
    : !parties.length || differences.some(d => d.difference === null) ? 'unreadable' : 'matched';
  return { status, differences };
}

/** Totals are source-specific and partial where some party figures were unreadable. */
export function buildCollation(records: ComparisonRecord[], source: 'irev' | 'eyewitness') {
  const sheets = records.filter(record => record[source]);
  if (!sheets.length) return null;
  const partyTotals: Record<string, number> = {};
  const partyReadCounts: Record<string, number> = {};
  for (const record of sheets) {
    for (const [party, value] of Object.entries(record[source]!.votes)) {
      if (!readable(value)) continue;
      partyTotals[party] = (partyTotals[party] ?? 0) + value;
      partyReadCounts[party] = (partyReadCounts[party] ?? 0) + 1;
    }
  }
  return { sheetCount: sheets.length, partyTotals, partyReadCounts,
    pairedCount: sheets.filter(record => record.irev && record.eyewitness).length };
}

export function unconnectedComparison(): ComparisonResponse {
  return {
    election: { id: 'osun-2026-governorship', label: 'Osun 2026 Governorship' },
    sources: {
      irev: { status: 'not-connected', label: 'INEC IReV', detail: 'An approved IReV feed contract is required before public comparisons can begin.' },
      eyewitness: { status: 'not-connected', label: 'Eyewitness reports', detail: 'A verified production feed with public-safe result records and evidence permissions is required.' },
    },
    retrievedAt: null,
    records: [],
  };
}
