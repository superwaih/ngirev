import { describe, expect, it } from 'vitest';
import { calculateContestResult, calculateResultStatus } from './resultStatus.js';

describe('calculateContestResult', () => {
  it('reports pending with no approved results', () => {
    const result = calculateContestResult({ expectedPollingUnits: 10 });
    expect(result.status).toBe('pending');
    expect(result.approvedPollingUnitCount).toBe(0);
    expect(result.approvedPollingUnitPercentage).toBe(0);
    expect(result.leaderPartyIds).toEqual([]);
  });

  it('aggregates approved PU totals and reports a partial leader', () => {
    const result = calculateContestResult({
      expectedPollingUnits: ['pu-1', 'pu-2', 'pu-3'],
      approvedPollingUnitPartyTotals: [
        { pollingUnitId: 'pu-1', partyTotals: { PDP: 80, APC: 100 } },
        { pollingUnitId: 'pu-2', partyTotals: { PDP: 120, APC: 90 } },
      ],
      candidateMetadataByParty: {
        APC: { candidateId: 'candidate-apc', name: 'A. Candidate' },
        PDP: { candidateId: 'candidate-pdp', name: 'P. Candidate' },
      },
    });
    expect(result.status).toBe('leading');
    expect(result.partyTotals).toEqual({ PDP: 200, APC: 190 });
    expect(result.approvedPollingUnitCount).toBe(2);
    expect(result.approvedPollingUnitPercentage).toBeCloseTo(66.6666666667);
    expect(result.rankedParties.map(({ partyId, votes, rank }) => [partyId, votes, rank]))
      .toEqual([['PDP', 200, 1], ['APC', 190, 2]]);
    expect(result.rankedCandidates[0].candidate?.name).toBe('P. Candidate');
    expect(result.leaderPartyIds).toEqual(['PDP']);
    expect(result.leaderCandidateIds).toEqual(['candidate-pdp']);
  });

  it('uses aggregate totals when an aggregate approved count is supplied', () => {
    const result = calculateContestResult({
      expectedPollingUnits: 4,
      approvedPollingUnitCount: 4,
      aggregatePartyTotals: { APC: 500, PDP: 450 },
    });
    expect(result.status).toBe('ready');
    expect(result.approvedPollingUnitPercentage).toBe(100);
    expect(result.leaderPartyIds).toEqual(['APC']);
  });

  it('handles ties without choosing an arbitrary winner', () => {
    const result = calculateContestResult({
      expectedPollingUnits: 2,
      approvedPollingUnitCount: 2,
      aggregatePartyTotals: { ZLP: 100, APC: 100, PDP: 90 },
      candidateMetadataByParty: {
        APC: { candidateId: 'apc-candidate' },
        ZLP: { candidateId: 'zlp-candidate' },
      },
    });
    expect(result.status).toBe('tied');
    expect(result.rankedParties.map(item => [item.partyId, item.rank]))
      .toEqual([['APC', 1], ['ZLP', 1], ['PDP', 3]]);
    expect(result.leaderPartyIds).toEqual(['APC', 'ZLP']);
    expect(result.leaderCandidateIds).toEqual(['apc-candidate', 'zlp-candidate']);
  });

  it('uses party IDs as a deterministic ranking tiebreaker', () => {
    const input = {
      expectedPollingUnits: 3,
      approvedPollingUnitCount: 1,
      aggregatePartyTotals: { ZZZ: 1, AAA: 1 },
    };
    expect(calculateContestResult(input).rankedParties.map(party => party.partyId))
      .toEqual(['AAA', 'ZZZ']);
    expect(calculateResultStatus(input)).toEqual(calculateContestResult(input));
  });

  it('never declares from full arithmetic coverage alone', () => {
    const result = calculateContestResult({
      expectedPollingUnits: 1,
      approvedPollingUnitCount: 1,
      aggregatePartyTotals: { APC: 42, PDP: 2 },
    });
    expect(result.status).toBe('ready');
  });

  it('uses only an explicit authority declaration for declared status', () => {
    const result = calculateContestResult({
      expectedPollingUnits: 5,
      approvedPollingUnitCount: 1,
      aggregatePartyTotals: { APC: 20, PDP: 100 },
      authoritativeDeclaration: {
        winnerPartyId: 'APC',
        winnerCandidateId: 'candidate-apc',
        declarationId: 'official-1',
      },
    });
    expect(result.status).toBe('declared');
    expect(result.authoritativeDeclaration?.winnerPartyId).toBe('APC');
  });

  it('honours an explicit authoritative dispute over arithmetic', () => {
    const result = calculateContestResult({
      expectedPollingUnits: 1,
      approvedPollingUnitCount: 1,
      aggregatePartyTotals: { APC: 100 },
      authoritativeDeclaration: { outcome: 'disputed' },
    });
    expect(result.status).toBe('disputed');
  });

  it('rejects ambiguous, invalid, and double-countable inputs', () => {
    expect(() => calculateContestResult({
      expectedPollingUnits: 1,
      aggregatePartyTotals: { APC: 1 },
    })).toThrow(/approvedPollingUnitCount is required/);
    expect(() => calculateContestResult({
      expectedPollingUnits: 1,
      approvedPollingUnitCount: 1,
      aggregatePartyTotals: { APC: 1 },
      approvedPollingUnitPartyTotals: [],
    })).toThrow(/not both/);
    expect(() => calculateContestResult({
      expectedPollingUnits: 1,
      approvedPollingUnitPartyTotals: [
        { pollingUnitId: 'pu-1', partyTotals: { APC: 1 } },
        { pollingUnitId: 'pu-1', partyTotals: { APC: 1 } },
      ],
    })).toThrow(/unique/);
    expect(() => calculateContestResult({
      expectedPollingUnits: 1,
      approvedPollingUnitCount: 1,
      aggregatePartyTotals: { APC: -1 },
    })).toThrow(/non-negative/);
  });
});