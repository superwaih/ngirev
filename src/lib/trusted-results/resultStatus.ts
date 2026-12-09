/**
 * Pure, presentation-independent contest result status calculation.
 *
 * A computed tally can show who is currently ahead, but it can never declare
 * a winner. `declared` and `disputed` are reserved for an authority's explicit
 * statement in `authoritativeDeclaration`.
 */

export type PartyTotals = Readonly<Record<string, number>>;

export interface ApprovedPollingUnitPartyTotals {
  pollingUnitId: string;
  partyTotals: PartyTotals;
}

export interface CandidateMetadata {
  /** The candidate's stable identifier, if one is available. */
  candidateId?: string;
  name?: string;
  [key: string]: unknown;
}

export interface AuthoritativeDeclaration {
  /**
   * A declaration without an outcome is treated as a winner declaration for
   * compatibility with authorities that only provide winner information.
   */
  outcome?: 'declared' | 'disputed';
  winnerPartyId?: string;
  winnerCandidateId?: string;
  declarationId?: string;
  declaredAt?: string;
}

export interface ContestResultInput {
  /** A count or the known, unique identifiers of all expected polling units. */
  expectedPollingUnits: number | readonly string[];
  /**
   * Per-PU approved totals. Use this when the source data is available at PU
   * level; duplicate polling-unit IDs are rejected rather than double counted.
   */
  approvedPollingUnitPartyTotals?: readonly ApprovedPollingUnitPartyTotals[];
  /**
   * An already-approved aggregate. When used, approvedPollingUnitCount is
   * required because an aggregate alone does not communicate coverage.
   */
  aggregatePartyTotals?: PartyTotals;
  approvedPollingUnitCount?: number;
  candidateMetadataByParty?: Readonly<Record<string, CandidateMetadata>>;
  authoritativeDeclaration?: AuthoritativeDeclaration;
}

export type ContestStatus =
  | 'pending'
  | 'leading'
  | 'tied'
  | 'ready'
  | 'declared'
  | 'disputed';

export interface RankedParty {
  partyId: string;
  votes: number;
  rank: number;
  candidate?: CandidateMetadata;
}

export interface ContestResult {
  status: ContestStatus;
  expectedPollingUnitCount: number;
  approvedPollingUnitCount: number;
  approvedPollingUnitPercentage: number;
  partyTotals: Record<string, number>;
  rankedParties: RankedParty[];
  /** Alias of the party ranking with candidate metadata attached by party. */
  rankedCandidates: RankedParty[];
  leaderPartyIds: string[];
  leaderCandidateIds: string[];
  authoritativeDeclaration?: AuthoritativeDeclaration;
}

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative safe integer`);
  }
}

function assertPartyTotals(totals: PartyTotals, label: string): void {
  for (const [partyId, votes] of Object.entries(totals)) {
    if (!partyId) throw new Error(`${label} contains an empty party ID`);
    assertNonNegativeInteger(votes, `${label}.${partyId}`);
  }
}

function expectedCount(expectedPollingUnits: number | readonly string[]): number {
  if (typeof expectedPollingUnits === 'number') {
    assertNonNegativeInteger(expectedPollingUnits, 'expectedPollingUnits');
    return expectedPollingUnits;
  }

  const ids = new Set(expectedPollingUnits);
  if (ids.size !== expectedPollingUnits.length || ids.has('')) {
    throw new Error('expectedPollingUnits must contain unique, non-empty IDs');
  }
  return ids.size;
}

function addTotals(target: Record<string, number>, source: PartyTotals): void {
  assertPartyTotals(source, 'partyTotals');
  for (const [partyId, votes] of Object.entries(source)) {
    target[partyId] = (target[partyId] ?? 0) + votes;
  }
}

function calculateApprovedTotals(input: ContestResultInput): {
  approvedCount: number;
  totals: Record<string, number>;
} {
  const perPollingUnit = input.approvedPollingUnitPartyTotals;
  const aggregate = input.aggregatePartyTotals;
  if (perPollingUnit && aggregate) {
    throw new Error('Provide approvedPollingUnitPartyTotals or aggregatePartyTotals, not both');
  }

  if (perPollingUnit) {
    if (input.approvedPollingUnitCount !== undefined) {
      throw new Error('approvedPollingUnitCount cannot be used with per-PU totals');
    }
    const ids = new Set<string>();
    const totals: Record<string, number> = {};
    for (const pollingUnit of perPollingUnit) {
      if (!pollingUnit.pollingUnitId || ids.has(pollingUnit.pollingUnitId)) {
        throw new Error('approvedPollingUnitPartyTotals must contain unique, non-empty pollingUnitId values');
      }
      ids.add(pollingUnit.pollingUnitId);
      addTotals(totals, pollingUnit.partyTotals);
    }
    return { approvedCount: ids.size, totals };
  }

  if (aggregate) {
    if (input.approvedPollingUnitCount === undefined) {
      throw new Error('approvedPollingUnitCount is required with aggregatePartyTotals');
    }
    assertNonNegativeInteger(input.approvedPollingUnitCount, 'approvedPollingUnitCount');
    const totals: Record<string, number> = {};
    addTotals(totals, aggregate);
    return { approvedCount: input.approvedPollingUnitCount, totals };
  }

  if (input.approvedPollingUnitCount !== undefined) {
    throw new Error('approvedPollingUnitCount requires aggregatePartyTotals');
  }
  return { approvedCount: 0, totals: {} };
}

/**
 * Calculates a transparent, non-authoritative contest snapshot.
 *
 * At equal vote totals, party IDs provide the deterministic display order, but
 * every tied party remains a leader and receives the same competition rank.
 */
export function calculateContestResult(input: ContestResultInput): ContestResult {
  const expected = expectedCount(input.expectedPollingUnits);
  const { approvedCount, totals } = calculateApprovedTotals(input);
  if (approvedCount > expected) {
    throw new Error('approvedPollingUnitCount cannot exceed expectedPollingUnits');
  }

  const metadata = input.candidateMetadataByParty ?? {};
  const partyIds = new Set([...Object.keys(totals), ...Object.keys(metadata)]);
  for (const partyId of partyIds) totals[partyId] ??= 0;

  const rankedParties = [...partyIds]
    .sort((left, right) => totals[right] - totals[left] || left.localeCompare(right))
    .map((partyId, index, sorted) => ({
      partyId,
      votes: totals[partyId],
      rank: index === 0 || totals[partyId] !== totals[sorted[index - 1]]
        ? index + 1
        : 0,
      candidate: metadata[partyId],
    }))
    .map((entry, index, ranked) => ({
      ...entry,
      rank: entry.rank || ranked[index - 1].rank,
    }));

  const highestVotes = rankedParties[0]?.votes;
  const leaderPartyIds = highestVotes === undefined || highestVotes === 0
    ? []
    : rankedParties.filter(entry => entry.votes === highestVotes).map(entry => entry.partyId);
  const leaderCandidateIds = leaderPartyIds
    .map(partyId => metadata[partyId]?.candidateId)
    .filter((candidateId): candidateId is string => Boolean(candidateId));

  const declaration = input.authoritativeDeclaration;
  const declaredOutcome = declaration?.outcome ?? (declaration ? 'declared' : undefined);
  let status: ContestStatus;
  if (declaredOutcome === 'disputed') status = 'disputed';
  else if (declaredOutcome === 'declared') status = 'declared';
  else if (approvedCount === 0 || leaderPartyIds.length === 0) status = 'pending';
  else if (leaderPartyIds.length > 1) status = 'tied';
  else if (expected > 0 && approvedCount === expected) status = 'ready';
  else status = 'leading';

  return {
    status,
    expectedPollingUnitCount: expected,
    approvedPollingUnitCount: approvedCount,
    approvedPollingUnitPercentage: expected === 0 ? 0 : (approvedCount / expected) * 100,
    partyTotals: totals,
    rankedParties,
    rankedCandidates: rankedParties,
    leaderPartyIds,
    leaderCandidateIds,
    authoritativeDeclaration: declaration,
  };
}

/** A concise name for consumers that only need the contest status snapshot. */
export const calculateResultStatus = calculateContestResult;