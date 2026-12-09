import { NextRequest, NextResponse } from 'next/server';
import { getPool, withTx } from '@/lib/trusted-results/db';
import { requireRole, requireSession } from '@/lib/trusted-results/session';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireSession(req);
  if (!auth.ok) return auth.response;
  const { id } = await params;
  try {
    const result = await getPool().query(
      `SELECT id,name,party_code,ballot_number,constituency_id
       FROM tr_election_candidates WHERE election_id=$1
       ORDER BY ballot_number NULLS LAST,party_code,name`,
      [id],
    );
    return NextResponse.json({
      candidates: result.rows.map(row => ({
        id: row.id,
        name: row.name,
        partyCode: row.party_code,
        ballotNumber: row.ballot_number,
        constituencyId: row.constituency_id,
      })),
    });
  } catch (error) {
    console.error('[trusted-results/candidates GET]', error);
    return NextResponse.json({ error: 'Failed to load candidates' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  const name = String(body?.name ?? '').trim();
  const partyCode = String(body?.partyCode ?? body?.party_code ?? '').trim().toUpperCase();
  const ballotNumber = body?.ballotNumber == null ? null : Number(body.ballotNumber);
  if (!name || !/^[A-Z0-9-]{1,20}$/.test(partyCode)) {
    return NextResponse.json({ error: 'Candidate name and valid party code are required' }, { status: 400 });
  }
  if (ballotNumber !== null && (!Number.isSafeInteger(ballotNumber) || ballotNumber < 1)) {
    return NextResponse.json({ error: 'Ballot number must be a positive integer' }, { status: 400 });
  }
  try {
    const result = await withTx(async client => {
      const election = await client.query(
        `SELECT e.constituency_id,
                EXISTS(SELECT 1 FROM tr_submissions s WHERE s.election_id=e.id) AS has_submissions,
                EXISTS(SELECT 1 FROM tr_result_declaration_events ev WHERE ev.election_id=e.id) AS has_decision_history
         FROM tr_elections e WHERE e.id=$1 FOR UPDATE OF e`,
        [id],
      );
      if (!election.rowCount) return { kind: 'missing' as const };
      if (!election.rows[0].constituency_id) return { kind: 'not-legislative' as const };
      if (election.rows[0].has_submissions) return { kind: 'locked' as const };
      if (election.rows[0].has_decision_history) return { kind: 'decided' as const };
      const inserted = await client.query(
        `INSERT INTO tr_election_candidates
           (election_id,constituency_id,name,party_code,ballot_number)
         VALUES ($1,$2,$3,$4,$5)
         RETURNING id,name,party_code,ballot_number,constituency_id`,
        [id, election.rows[0].constituency_id, name, partyCode, ballotNumber],
      );
      return { kind: 'created' as const, row: inserted.rows[0] };
    });
    if (result.kind === 'missing') {
      return NextResponse.json({ error: 'Election not found' }, { status: 404 });
    }
    if (result.kind === 'not-legislative') {
      return NextResponse.json({ error: 'Candidates can only be added to a constituency election' }, { status: 409 });
    }
    if (result.kind === 'locked') {
      return NextResponse.json({ error: 'The candidate ballot is locked after submissions begin' }, { status: 409 });
    }
    if (result.kind === 'decided') {
      return NextResponse.json({ error: 'The candidate ballot is permanently locked after an authoritative decision' }, { status: 409 });
    }
    return NextResponse.json({
      id: result.row.id,
      name: result.row.name,
      partyCode: result.row.party_code,
      ballotNumber: result.row.ballot_number,
      constituencyId: result.row.constituency_id,
    }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error && /unique/i.test(error.message)
      ? 'This party already has a candidate in the contest'
      : 'Failed to add candidate';
    return NextResponse.json({ error: message }, { status: 409 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const candidateId = new URL(req.url).searchParams.get('candidateId')?.trim();
  if (!candidateId) {
    return NextResponse.json({ error: 'candidateId is required' }, { status: 400 });
  }
  try {
    const result = await withTx(async client => {
      const election = await client.query(
        `SELECT EXISTS(SELECT 1 FROM tr_submissions WHERE election_id=$1) AS has_submissions,
                EXISTS(SELECT 1 FROM tr_result_declaration_events WHERE election_id=$1) AS has_decision_history
         FROM tr_elections WHERE id=$1 FOR UPDATE`,
        [id],
      );
      if (!election.rowCount) return { kind: 'missing' as const };
      if (election.rows[0].has_submissions) return { kind: 'locked' as const };
      if (election.rows[0].has_decision_history) return { kind: 'decided' as const };
      const deleted = await client.query(
        `DELETE FROM tr_election_candidates WHERE id=$1 AND election_id=$2 RETURNING id`,
        [candidateId, id],
      );
      return deleted.rowCount ? { kind: 'deleted' as const } : { kind: 'missing-candidate' as const };
    });
    if (result.kind !== 'deleted') {
      return NextResponse.json({
        error: result.kind === 'decided'
          ? 'The candidate ballot is permanently locked after an authoritative decision'
          : 'Candidate not found or the ballot is locked after submissions begin',
      }, { status: result.kind === 'missing' ? 404 : 409 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[trusted-results/candidates DELETE]', error);
    return NextResponse.json({ error: 'Failed to remove candidate' }, { status: 500 });
  }
}