/**
 * aggregation.ts – pure domain helpers for public result aggregation.
 *
 * Handles:
 *  - Aggregating EC8A counts across approved submissions for an election
 *  - Privacy serialization (strips reporter/reviewer/contact/payment data)
 */

export interface SubmissionCounts {
  accreditedVoters: number | null;
  votesCast: number | null;
  validVotes: number | null;
  rejectedVotes: number | null;
  partyVotes: Record<string, number>;
}

export interface PublicSubmission {
  id: string;
  electionId: string;
  pollingUnitId: string;
  pollingUnitCode: string;
  pollingUnitName: string;
  formType: string;
  capturedAt: string | null;
  latitude: number | null;
  longitude: number | null;
  counts: SubmissionCounts;
  hasMedia: boolean;
  approvedAt: string;
}

export interface AggregatedResult {
  electionId: string;
  totalPollingUnits: number;
  totalAccreditedVoters: number;
  totalVotesCast: number;
  totalValidVotes: number;
  totalRejectedVotes: number;
  partyTotals: Record<string, number>;
  submissions: PublicSubmission[];
}

/** Sum nullable numbers, treating null as 0 */
function sumNullable(values: (number | null)[]): number {
  return values.reduce<number>((acc, v) => acc + (v ?? 0), 0);
}

/** Merge multiple party-vote maps */
function mergePartyVotes(maps: Record<string, number>[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const map of maps) {
    for (const [party, votes] of Object.entries(map)) {
      result[party] = (result[party] ?? 0) + votes;
    }
  }
  return result;
}

/**
 * Aggregate approved EC8A submissions for a single election into a
 * public-safe summary. All reporter/reviewer identity fields must be
 * stripped before passing submissions here.
 */
export function aggregateEC8AResults(
  electionId: string,
  submissions: PublicSubmission[],
): AggregatedResult {
  const ec8a = submissions.filter(s => s.formType === 'EC8A');
  return {
    electionId,
    totalPollingUnits: ec8a.length,
    totalAccreditedVoters: sumNullable(ec8a.map(s => s.counts.accreditedVoters)),
    totalVotesCast: sumNullable(ec8a.map(s => s.counts.votesCast)),
    totalValidVotes: sumNullable(ec8a.map(s => s.counts.validVotes)),
    totalRejectedVotes: sumNullable(ec8a.map(s => s.counts.rejectedVotes)),
    partyTotals: mergePartyVotes(ec8a.map(s => s.counts.partyVotes)),
    submissions,
  };
}

/**
 * Strip all non-public fields from a raw DB submission row.
 * This is the canonical privacy serializer – call it before any
 * public-facing endpoint sends submission data.
 */
export interface RawSubmissionRow {
  id: string;
  election_id: string;
  polling_unit_id: string;
  pu_code?: string;
  pu_name?: string;
  form_type: string;
  captured_at: Date | string | null;
  latitude: string | number | null;
  longitude: string | number | null;
  accuracy: string | number | null;
  accredited_voters: number | null;
  votes_cast: number | null;
  valid_votes: number | null;
  rejected_votes: number | null;
  party_votes: Record<string, number> | null;
  has_media?: boolean;
  approved_at?: Date | string | null;
  // Fields that must NOT appear in public output:
  reporter_id?: unknown;
  reviewer_id?: unknown;
  [key: string]: unknown;
}

export function toPublicSubmission(row: RawSubmissionRow): PublicSubmission {
  return {
    id: row.id,
    electionId: row.election_id,
    pollingUnitId: row.polling_unit_id,
    pollingUnitCode: row.pu_code ?? '',
    pollingUnitName: row.pu_name ?? '',
    formType: row.form_type,
    capturedAt: row.captured_at ? String(row.captured_at) : null,
    latitude: row.latitude != null ? Number(row.latitude) : null,
    longitude: row.longitude != null ? Number(row.longitude) : null,
    counts: {
      accreditedVoters: row.accredited_voters ?? null,
      votesCast: row.votes_cast ?? null,
      validVotes: row.valid_votes ?? null,
      rejectedVotes: row.rejected_votes ?? null,
      partyVotes: row.party_votes ?? {},
    },
    hasMedia: Boolean(row.has_media),
    approvedAt: row.approved_at ? String(row.approved_at) : '',
  };
}
