import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/trusted-results/session';
import { withTx } from '@/lib/trusted-results/db';
import {
  isSupportedElectionType,
  parseElectionCoverageSelection,
  pollingUnitCountForCoverage,
  populateElectionPollingUnits,
  validateElectionCoverage,
} from '@/lib/trusted-results/electionCoverage';
import { getConstituency } from '@/lib/trusted-results/constituencies';

const STATUSES = ['upcoming', 'active', 'collation', 'concluded'];

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  const name = String(body.name ?? '').trim();
  const type = String(body.type ?? '').trim();
  const electionDate = String(body.electionDate ?? body.election_date ?? '').trim();
  const state = String(body.state ?? '').trim();
  const status = String(body.status ?? '');
  if (Array.isArray(body.pollingUnits) || Array.isArray(body.polling_units_scope)) {
    return NextResponse.json(
      { error: 'Manual polling-unit lists are no longer accepted; select State or National coverage' },
      { status: 400 },
    );
  }
  if (!name || !isSupportedElectionType(type) || !/^\d{4}-\d{2}-\d{2}$/.test(electionDate) || !state || !STATUSES.includes(status)) {
    return NextResponse.json({ error: 'Invalid election details' }, { status: 400 });
  }
  try {
    const parsedCoverage = parseElectionCoverageSelection(
      body.pollingUnitCoverage ?? body.polling_unit_coverage,
    );
    const coverage = parsedCoverage
      ? validateElectionCoverage(type, state, parsedCoverage)
      : null;
    const replacingScope = coverage !== null;
    const pollingUnitCount = coverage ? pollingUnitCountForCoverage(coverage) : 0;
    const constituency = coverage?.mode === 'constituency'
      ? getConstituency(coverage.constituencyId)
      : undefined;

    const found = await withTx(async client => {
      const current = await client.query(
        `SELECT type, state, constituency_id FROM tr_elections WHERE id=$1 FOR UPDATE`,
        [id],
      );
      if (!current.rowCount) return false;
      const typeOrStateChanged = current.rows[0].type !== type || current.rows[0].state !== state;
      if (typeOrStateChanged && !replacingScope) {
        throw new Error('Changing election type or jurisdiction requires replacing polling-unit coverage');
      }
      if (replacingScope) {
        const blockers = await client.query(
          `SELECT
             EXISTS(SELECT 1 FROM tr_submissions WHERE election_id=$1) AS has_submissions,
             EXISTS(SELECT 1 FROM tr_election_candidates WHERE election_id=$1) AS has_candidates,
             EXISTS(SELECT 1 FROM tr_result_declarations WHERE election_id=$1) AS has_declaration`,
          [id],
        );
        if (blockers.rows[0]?.has_submissions) {
          throw new Error('Polling-unit scope cannot be replaced after submissions exist');
        }
        if (blockers.rows[0]?.has_candidates || blockers.rows[0]?.has_declaration) {
          throw new Error('Remove the configured ballot and declaration before replacing constituency scope');
        }
      }

      const updated = await client.query(
        `UPDATE tr_elections SET name=$1,type=$2,election_date=$3,state=$4,status=$5,
          polling_units=CASE WHEN $6::boolean THEN $7 ELSE polling_units END,
          constituency_id=CASE WHEN $6::boolean THEN $8 ELSE constituency_id END,
          constituency_code=CASE WHEN $6::boolean THEN $9 ELSE constituency_code END,
          constituency_name=CASE WHEN $6::boolean THEN $10 ELSE constituency_name END,
          constituency_level=CASE WHEN $6::boolean THEN $11 ELSE constituency_level END,
          updated_at=NOW()
         WHERE id=$12 RETURNING id`,
        [
          name, type, electionDate, state, status, replacingScope, pollingUnitCount,
          constituency?.id ?? null,
          constituency?.code ?? null,
          constituency?.name ?? null,
          constituency?.level ?? null,
          id,
        ],
      );
      if (replacingScope) {
        await client.query(`DELETE FROM tr_polling_units WHERE election_id=$1`, [id]);
        await populateElectionPollingUnits(client, id, coverage!);
        if (constituency) {
          await client.query(
            `UPDATE tr_polling_units SET constituency_id=$1 WHERE election_id=$2`,
            [constituency.id, id],
          );
        }
      }
      return true;
    });
    return found ? NextResponse.json({ id }) : NextResponse.json({ error: 'Election not found' }, { status: 404 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to update election' }, { status: 409 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;
  const { id } = await params;
  try {
    const deleted = await withTx(async client => {
      const election = await client.query(
        `SELECT id FROM tr_elections WHERE id=$1 FOR UPDATE`,
        [id],
      );
      if (!election.rowCount) return { rowCount: 0 };
      const blockers = await client.query(
        `SELECT
           EXISTS(SELECT 1 FROM tr_submissions WHERE election_id=$1) AS has_submissions,
           EXISTS(SELECT 1 FROM tr_result_declaration_events WHERE election_id=$1) AS has_decision_history`,
        [id],
      );
      if (blockers.rows[0]?.has_submissions) {
        throw new Error('Elections with submissions cannot be deleted; conclude them instead');
      }
      if (blockers.rows[0]?.has_decision_history) {
        throw new Error('Elections with authoritative decision history cannot be deleted');
      }
      return client.query(`DELETE FROM tr_elections WHERE id=$1 RETURNING id`, [id]);
    });
    return deleted.rowCount ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Election not found' }, { status: 404 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to delete election' }, { status: 409 });
  }
}