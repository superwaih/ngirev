import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/trusted-results/session';
import { getPool, withTx } from '@/lib/trusted-results/db';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;
  const { id } = await params;
  try {
    const [current, history] = await Promise.all([
      getPool().query(
        `SELECT d.outcome,d.winner_candidate_id,d.source,d.note,d.declared_by,d.declared_at,d.updated_at,
                c.name AS winner_name,c.party_code AS winner_party
         FROM tr_result_declarations d
         LEFT JOIN tr_election_candidates c ON c.id=d.winner_candidate_id
         WHERE d.election_id=$1`,
        [id],
      ),
      getPool().query(
        `SELECT ev.id,ev.outcome,ev.winner_candidate_id,ev.source,ev.note,ev.actor_id,ev.created_at,
                c.name AS winner_name,c.party_code AS winner_party
         FROM tr_result_declaration_events ev
         LEFT JOIN tr_election_candidates c ON c.id=ev.winner_candidate_id
         WHERE ev.election_id=$1 ORDER BY ev.created_at DESC`,
        [id],
      ),
    ]);
    const serialize = (row: Record<string, unknown>) => ({
      id: row.id,
      outcome: row.outcome,
      winnerCandidateId: row.winner_candidate_id,
      winnerName: row.winner_name,
      winnerParty: row.winner_party,
      source: row.source,
      note: row.note,
      actorId: row.actor_id ?? row.declared_by,
      decidedAt: row.created_at ?? row.updated_at ?? row.declared_at,
    });
    return NextResponse.json({
      current: current.rows[0] ? serialize(current.rows[0]) : null,
      history: history.rows.map(serialize),
    });
  } catch (error) {
    console.error('[trusted-results/declaration GET]', error);
    return NextResponse.json({ error: 'Failed to load declaration history' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  const outcome = String(body?.outcome ?? '');
  const winnerCandidateId = String(body?.winnerCandidateId ?? body?.winner_candidate_id ?? '').trim() || null;
  const source = String(body?.source ?? '').trim();
  const note = String(body?.note ?? '').trim() || null;
  if (!['declared', 'disputed'].includes(outcome) || !source || (outcome === 'declared' && !winnerCandidateId)) {
    return NextResponse.json({
      error: 'Outcome, authoritative source and a winner for declared results are required',
    }, { status: 400 });
  }
  try {
    await withTx(async client => {
      const election = await client.query(
        `SELECT constituency_id FROM tr_elections WHERE id=$1 FOR UPDATE`,
        [id],
      );
      if (!election.rowCount) throw new Error('Election not found');
      if (!election.rows[0].constituency_id) {
        throw new Error('Declarations through this workflow require a constituency election');
      }
      if (winnerCandidateId) {
        const candidate = await client.query(
          `SELECT 1 FROM tr_election_candidates WHERE id=$1 AND election_id=$2`,
          [winnerCandidateId, id],
        );
        if (!candidate.rowCount) throw new Error('Winner must be a candidate in this election');
      }
      await client.query(
        `INSERT INTO tr_result_declarations
           (election_id,outcome,winner_candidate_id,source,note,declared_by)
         VALUES ($1,$2,$3,$4,$5,$6)
         ON CONFLICT (election_id) DO UPDATE SET
           outcome=EXCLUDED.outcome,winner_candidate_id=EXCLUDED.winner_candidate_id,
           source=EXCLUDED.source,note=EXCLUDED.note,declared_by=EXCLUDED.declared_by,
            declared_at=NOW(),updated_at=NOW()`,
        [id, outcome, winnerCandidateId, source, note, auth.session.userId],
      );
      await client.query(
        `INSERT INTO tr_result_declaration_events
           (election_id,outcome,winner_candidate_id,source,note,actor_id)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [id, outcome, winnerCandidateId, source, note, auth.session.userId],
      );
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Failed to record declaration',
    }, { status: 409 });
  }
}