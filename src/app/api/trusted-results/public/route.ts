import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/trusted-results/db';
import { calculateContestResult } from '@/lib/trusted-results/resultStatus';

type SafeRow = {
  id: string;
  election_id: string;
  polling_unit_id: string;
  form_type: 'EC8A' | 'BVAS';
  accredited_voters: number | null;
  votes_cast: number | null;
  valid_votes: number | null;
  rejected_votes: number | null;
  party_votes: Record<string, number> | null;
  captured_at: Date | string | null;
  pu_code: string;
  pu_name: string;
  ward: string | null;
  lga: string | null;
  pu_state: string;
  media_id: string | null;
};

export async function GET(req: NextRequest): Promise<NextResponse> {
  const electionId = new URL(req.url).searchParams.get('electionId')?.trim() || null;
  try {
    const elections = await getPool().query(
       `SELECT DISTINCT e.id,e.name,e.type,e.election_date,e.state,e.polling_units,
               e.constituency_id,e.constituency_code,e.constituency_name,e.constituency_level,
               d.outcome,d.winner_candidate_id,d.source AS declaration_source,
               d.note AS declaration_note,d.declared_at
       FROM tr_elections e
       JOIN tr_submissions s
         ON s.election_id=e.id AND s.status='approved' AND s.form_type='EC8A'
       LEFT JOIN tr_result_declarations d ON d.election_id=e.id
       WHERE ($1::text IS NULL OR e.id=$1)
       ORDER BY e.election_date DESC,e.name`,
      [electionId],
    );
    const payload = [];
    for (const election of elections.rows) {
      const evidenceResult = await getPool().query(
        `SELECT s.id,s.election_id,s.polling_unit_id,s.form_type,
                s.accredited_voters,s.votes_cast,s.valid_votes,s.rejected_votes,
                s.party_votes,s.captured_at,
                pu.pu_code,pu.name AS pu_name,pu.ward,pu.lga,pu.state AS pu_state,
                (SELECT m.id FROM tr_submission_media m WHERE m.submission_id=s.id LIMIT 1) AS media_id
         FROM tr_submissions s
         JOIN tr_polling_units pu ON pu.id=s.polling_unit_id
         WHERE s.election_id=$1 AND s.status='approved' AND s.form_type='EC8A'
         ORDER BY pu.pu_code,s.form_type`,
        [election.id],
      );
      const rows = evidenceResult.rows as SafeRow[];
      const ec8aRows = rows.filter(row => row.form_type === 'EC8A');
      const puMap = new Map<string, Record<string, unknown>>();
      const partyTotals: Record<string, number> = {};
      let totalAccredited = 0;
      let totalVotesCast = 0;
      let totalValidVotes = 0;
      let totalRejected = 0;

      for (const row of ec8aRows) {
        totalAccredited += Number(row.accredited_voters ?? 0);
        totalVotesCast += Number(row.votes_cast ?? 0);
        totalValidVotes += Number(row.valid_votes ?? 0);
        totalRejected += Number(row.rejected_votes ?? 0);
        for (const [party, votes] of Object.entries(row.party_votes ?? {})) {
          partyTotals[party] = (partyTotals[party] ?? 0) + Number(votes);
        }
        puMap.set(row.polling_unit_id, {
          puId: row.polling_unit_id,
          puCode: row.pu_code,
          puName: row.pu_name,
          ward: row.ward,
          lga: row.lga,
          state: row.pu_state,
          accredited: row.accredited_voters,
          votesCast: row.votes_cast,
          validVotes: row.valid_votes,
          rejectedVotes: row.rejected_votes,
          partyVotes: row.party_votes ?? {},
          capturedAt: row.captured_at,
          evidence: [],
        });
      }

      for (const row of rows) {
        const pu = puMap.get(row.polling_unit_id);
        if (!pu) continue; // BVAS never creates aggregate/public PU coverage by itself.
        (pu.evidence as Record<string, unknown>[]).push({
          evidenceId: row.id,
          formType: row.form_type,
          mediaId: row.media_id,
          capturedAt: row.captured_at,
        });
      }

      const candidates = election.constituency_id
        ? await getPool().query(
          `SELECT id,name,party_code,ballot_number
           FROM tr_election_candidates WHERE election_id=$1
           ORDER BY ballot_number NULLS LAST,party_code`,
          [election.id],
        )
        : { rows: [] };
      const candidateMetadata = Object.fromEntries(candidates.rows.map(candidate => [
        candidate.party_code,
        { candidateId: candidate.id, name: candidate.name, ballotNumber: candidate.ballot_number },
      ]));
      const declaredWinner = candidates.rows.find(
        candidate => candidate.id === election.winner_candidate_id,
      );
      const declaration = election.outcome ? {
        outcome: election.outcome,
        winnerCandidateId: election.winner_candidate_id ?? undefined,
        winnerPartyId: declaredWinner?.party_code,
        declaredAt: election.declared_at ? String(election.declared_at) : undefined,
        source: election.declaration_source,
        note: election.declaration_note,
      } : undefined;
      const contest = calculateContestResult({
        expectedPollingUnits: Number(election.polling_units ?? 0),
        aggregatePartyTotals: partyTotals,
        approvedPollingUnitCount: ec8aRows.length,
        candidateMetadataByParty: candidateMetadata,
        authoritativeDeclaration: declaration,
      });

      payload.push({
        electionId: election.id,
        electionName: election.name,
        electionType: election.type,
        electionDate: election.election_date,
        state: election.state,
        constituency: election.constituency_id ? {
          id: election.constituency_id,
          code: election.constituency_code,
          name: election.constituency_name,
          level: election.constituency_level,
        } : null,
        resultStatus: contest.status,
        reporting: {
          approvedPollingUnits: contest.approvedPollingUnitCount,
          expectedPollingUnits: contest.expectedPollingUnitCount,
          percentage: contest.approvedPollingUnitPercentage,
        },
        leaders: contest.leaderPartyIds,
        candidates: contest.rankedCandidates.map(candidate => ({
          id: candidate.candidate?.candidateId,
          name: candidate.candidate?.name,
          partyCode: candidate.partyId,
          votes: candidate.votes,
          rank: candidate.rank,
          percentage: totalValidVotes > 0 ? (candidate.votes / totalValidVotes) * 100 : 0,
          declaredWinner: declaration?.outcome === 'declared'
            && declaration.winnerCandidateId === candidate.candidate?.candidateId,
        })),
        declaration,
        totalApprovedPUs: ec8aRows.length,
        totalAccredited,
        totalVotesCast,
        totalValidVotes,
        totalRejected,
        partyTotals,
        pollingUnits: Array.from(puMap.values()),
      });
    }
    return NextResponse.json(
      { elections: payload },
      { headers: { 'Cache-Control': 'public, max-age=60, stale-while-revalidate=300' } },
    );
  } catch (error) {
    console.error('[trusted-results/public GET]', error);
    return NextResponse.json({ error: 'Failed to load approved results' }, { status: 500 });
  }
}