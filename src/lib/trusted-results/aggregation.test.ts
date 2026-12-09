/**
 * aggregation.test.ts – pure domain tests for result aggregation and privacy.
 */

import { describe, it, expect } from 'vitest';
import {
  aggregateEC8AResults,
  toPublicSubmission,
  type RawSubmissionRow,
  type PublicSubmission,
} from './aggregation.js';

// ─── helpers ────────────────────────────────────────────────────────────────

function makeRaw(overrides: Partial<RawSubmissionRow> = {}): RawSubmissionRow {
  return {
    id: 'sub-1',
    election_id: 'EL-2026-GOV-LA',
    polling_unit_id: 'pu-uuid-1',
    pu_code: 'LA/001/001',
    pu_name: 'Test PU Alpha',
    form_type: 'EC8A',
    captured_at: '2026-02-15T09:00:00Z',
    latitude: '6.5244',
    longitude: '3.3792',
    accuracy: '5.0',
    accredited_voters: 500,
    votes_cast: 450,
    valid_votes: 440,
    rejected_votes: 10,
    party_votes: { APC: 220, PDP: 220 },
    has_media: true,
    approved_at: '2026-02-15T10:00:00Z',
    // These fields must NOT appear in public output:
    reporter_id: '00000000-0000-0000-0000-000000000001',
    reviewer_id: '00000000-0000-0000-0000-000000000002',
    ...overrides,
  };
}

function makePub(overrides: Partial<PublicSubmission> = {}): PublicSubmission {
  return toPublicSubmission(makeRaw(overrides as Partial<RawSubmissionRow>));
}

// ─── toPublicSubmission ───────────────────────────────────────────────────────

describe('toPublicSubmission', () => {
  it('strips reporter_id and reviewer_id', () => {
    const pub = makePub();
    expect(pub).not.toHaveProperty('reporter_id');
    expect(pub).not.toHaveProperty('reviewer_id');
  });

  it('maps snake_case fields to camelCase', () => {
    const pub = makePub();
    expect(pub.electionId).toBe('EL-2026-GOV-LA');
    expect(pub.pollingUnitId).toBe('pu-uuid-1');
    expect(pub.pollingUnitCode).toBe('LA/001/001');
    expect(pub.pollingUnitName).toBe('Test PU Alpha');
    expect(pub.formType).toBe('EC8A');
  });

  it('coerces numeric strings from DB driver', () => {
    const pub = makePub();
    expect(typeof pub.latitude).toBe('number');
    expect(typeof pub.longitude).toBe('number');
    expect(pub.latitude).toBeCloseTo(6.5244);
    expect(pub.longitude).toBeCloseTo(3.3792);
  });

  it('handles null lat/lon gracefully', () => {
    const pub = toPublicSubmission(makeRaw({ latitude: null, longitude: null }));
    expect(pub.latitude).toBeNull();
    expect(pub.longitude).toBeNull();
  });

  it('places counts in nested counts object', () => {
    const pub = makePub();
    expect(pub.counts.accreditedVoters).toBe(500);
    expect(pub.counts.votesCast).toBe(450);
    expect(pub.counts.validVotes).toBe(440);
    expect(pub.counts.rejectedVotes).toBe(10);
    expect(pub.counts.partyVotes).toEqual({ APC: 220, PDP: 220 });
  });

  it('defaults partyVotes to empty object when null', () => {
    const pub = toPublicSubmission(makeRaw({ party_votes: null }));
    expect(pub.counts.partyVotes).toEqual({});
  });

  it('exposes hasMedia boolean', () => {
    expect(toPublicSubmission(makeRaw({ has_media: true })).hasMedia).toBe(true);
    expect(
      toPublicSubmission(makeRaw({ has_media: false })).hasMedia,
    ).toBe(false);
  });
});

// ─── aggregateEC8AResults ─────────────────────────────────────────────────────

describe('aggregateEC8AResults', () => {
  const electionId = 'EL-2026-GOV-LA';

  const sub1 = toPublicSubmission(makeRaw({
    id: 'sub-1',
    polling_unit_id: 'pu-1',
    pu_code: 'LA/001/001',
    accredited_voters: 500,
    votes_cast: 450,
    valid_votes: 440,
    rejected_votes: 10,
    party_votes: { APC: 220, PDP: 200, LP: 20 },
  }));

  const sub2 = toPublicSubmission(makeRaw({
    id: 'sub-2',
    polling_unit_id: 'pu-2',
    pu_code: 'LA/001/002',
    accredited_voters: 300,
    votes_cast: 280,
    valid_votes: 270,
    rejected_votes: 10,
    party_votes: { APC: 150, PDP: 100, LP: 20 },
  }));

  it('counts unique polling units correctly', () => {
    const agg = aggregateEC8AResults(electionId, [sub1, sub2]);
    expect(agg.totalPollingUnits).toBe(2);
  });

  it('sums accredited voters', () => {
    const agg = aggregateEC8AResults(electionId, [sub1, sub2]);
    expect(agg.totalAccreditedVoters).toBe(800);
  });

  it('sums votes cast', () => {
    const agg = aggregateEC8AResults(electionId, [sub1, sub2]);
    expect(agg.totalVotesCast).toBe(730);
  });

  it('sums valid votes', () => {
    const agg = aggregateEC8AResults(electionId, [sub1, sub2]);
    expect(agg.totalValidVotes).toBe(710);
  });

  it('sums rejected votes', () => {
    const agg = aggregateEC8AResults(electionId, [sub1, sub2]);
    expect(agg.totalRejectedVotes).toBe(20);
  });

  it('merges party totals across PUs', () => {
    const agg = aggregateEC8AResults(electionId, [sub1, sub2]);
    expect(agg.partyTotals).toEqual({ APC: 370, PDP: 300, LP: 40 });
  });

  it('returns empty aggregate for zero submissions', () => {
    const agg = aggregateEC8AResults(electionId, []);
    expect(agg.totalPollingUnits).toBe(0);
    expect(agg.totalAccreditedVoters).toBe(0);
    expect(agg.partyTotals).toEqual({});
  });

  it('treats null counts as 0', () => {
    const nullSub = toPublicSubmission(makeRaw({
      id: 'sub-null',
      accredited_voters: null,
      votes_cast: null,
      valid_votes: null,
      rejected_votes: null,
      party_votes: {},
    }));
    const agg = aggregateEC8AResults(electionId, [nullSub]);
    expect(agg.totalAccreditedVoters).toBe(0);
    expect(agg.totalVotesCast).toBe(0);
  });

  it('forwards submissions array in result', () => {
    const agg = aggregateEC8AResults(electionId, [sub1]);
    expect(agg.submissions).toHaveLength(1);
    expect(agg.submissions[0].id).toBe('sub-1');
  });

  it('filters out non-EC8A submissions from tallies', () => {
    const bvasSub = toPublicSubmission(makeRaw({
      id: 'sub-bvas',
      form_type: 'BVAS',
      accredited_voters: 999,
      party_votes: { APC: 999 },
    }));
    const agg = aggregateEC8AResults(electionId, [sub1, bvasSub]);
    // Only sub1 is EC8A
    expect(agg.totalPollingUnits).toBe(1);
    expect(agg.totalAccreditedVoters).toBe(500);
    // partyTotals only from EC8A
    expect(agg.partyTotals.APC).toBe(220);
  });
});

// ─── privacy: no leakage ─────────────────────────────────────────────────────

describe('privacy: aggregated public output', () => {
  it('submissions in aggregate do not contain reporter_id', () => {
    const raw = makeRaw({ reporter_id: 'secret-reporter-uuid' });
    const pub = toPublicSubmission(raw);
    const json = JSON.stringify(pub);
    expect(json).not.toContain('reporter_id');
    expect(json).not.toContain('secret-reporter-uuid');
  });

  it('submissions in aggregate do not contain reviewer_id', () => {
    const raw = makeRaw({ reviewer_id: 'secret-reviewer-uuid' });
    const pub = toPublicSubmission(raw);
    const json = JSON.stringify(pub);
    expect(json).not.toContain('reviewer_id');
    expect(json).not.toContain('secret-reviewer-uuid');
  });

  it('aggregated output does not contain contact-shaped data', () => {
    const agg = aggregateEC8AResults('EL-TEST', [makePub()]);
    const json = JSON.stringify(agg);
    // No email, phone, payment, reporter, reviewer fields
    expect(json).not.toMatch(/"(reporter|reviewer|contact|payment|email|phone)"/);
  });
});
