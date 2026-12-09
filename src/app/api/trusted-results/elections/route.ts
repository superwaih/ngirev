/**
 * GET /api/trusted-results/elections
 *
 * Returns all elections. Requires any valid session.
 * Optional query param: ?status=active|upcoming|collation|concluded
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRole, requireSession } from '@/lib/trusted-results/session';
import { getPool, withTx } from '@/lib/trusted-results/db';
import {
  isSupportedElectionType,
  parseElectionCoverageSelection,
  pollingUnitCountForCoverage,
  populateElectionPollingUnits,
  validateElectionCoverage,
} from '@/lib/trusted-results/electionCoverage';
import { getConstituency } from '@/lib/trusted-results/constituencies';

const VALID_STATUSES = ['upcoming', 'active', 'collation', 'concluded'];

function serializeElection(
  row: Record<string, unknown>,
  pollingUnits: Record<string, unknown>[],
  isAssigned?: boolean,
) {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    electionDate: row.election_date,
    state: row.state,
    status: row.status,
    constituency: row.constituency_id ? {
      id: row.constituency_id,
      code: row.constituency_code,
      name: row.constituency_name,
      level: row.constituency_level,
    } : null,
    pollingUnitCount: Number(row.polling_units ?? pollingUnits.length),
    pollingUnits: pollingUnits.map(pu => ({
      id: pu.id,
      code: pu.pu_code,
      name: pu.name,
      ward: pu.ward,
      lga: pu.lga,
      state: pu.state,
      registeredVoters: Number(pu.registered_voters ?? 0),
    })),
    ...(isAssigned === undefined ? {} : { isAssigned }),
  };
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const auth = requireSession(req);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status');

  try {
    let query: string;
    let params: string[];

    if (status && VALID_STATUSES.includes(status)) {
      query = `
        SELECT id, name, type, election_date, state, status, polling_units,
               constituency_id,constituency_code,constituency_name,constituency_level,created_at
        FROM tr_elections
        WHERE status = $1
        ORDER BY election_date DESC
      `;
      params = [status];
    } else {
      query = `
        SELECT id, name, type, election_date, state, status, polling_units,
               constituency_id,constituency_code,constituency_name,constituency_level,created_at
        FROM tr_elections
        ORDER BY election_date DESC
      `;
      params = [];
    }

    const result = await getPool().query(query, params);

    const isEyewitness = session.role === 'eyewitness';
    const puResult = isEyewitness
      ? await getPool().query(
        `SELECT pu.id, pu.election_id, pu.pu_code, pu.name, pu.ward, pu.lga,
                pu.state, pu.registered_voters
         FROM tr_reporter_assignments ra
          JOIN tr_reporters reporter
            ON reporter.id = ra.user_id AND reporter.status = 'approved'
         JOIN tr_polling_units pu ON pu.id = ra.polling_unit_id
         WHERE ra.user_id = $1 AND ra.active = TRUE
         ORDER BY pu.pu_code`,
        [session.userId],
      )
      : { rows: [] };
    const assignedElectionIds = new Set(puResult.rows.map(pu => pu.election_id));
    const elections = result.rows.map(row => serializeElection(
      row,
      puResult.rows.filter(pu => pu.election_id === row.id),
      isEyewitness ? assignedElectionIds.has(row.id) : undefined,
    ));

    return NextResponse.json({ elections });
  } catch (err) {
    console.error('[trusted-results/elections] DB error:', err);
    return NextResponse.json({ error: 'Failed to fetch elections' }, { status: 500 });
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;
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
  if (!name || !isSupportedElectionType(type) || !/^\d{4}-\d{2}-\d{2}$/.test(electionDate) || !state || !VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: 'name, supported type, valid election date, state and status are required' }, { status: 400 });
  }
  const id = String(body.id ?? `EL-${Date.now().toString(36).toUpperCase()}`);
  try {
    const parsedCoverage = parseElectionCoverageSelection(
      body.pollingUnitCoverage ?? body.polling_unit_coverage,
    );
    const coverage = parsedCoverage
      ? validateElectionCoverage(type, state, parsedCoverage)
      : null;
    if (!coverage) {
      return NextResponse.json(
        { error: 'Select State or National polling-unit coverage' },
        { status: 400 },
      );
    }
    const pollingUnitCount = pollingUnitCountForCoverage(coverage);
    const constituency = coverage.mode === 'constituency'
      ? getConstituency(coverage.constituencyId)
      : undefined;

    await withTx(async client => {
      await client.query(
        `INSERT INTO tr_elections (
           id,name,type,election_date,state,status,polling_units,
           constituency_id,constituency_code,constituency_name,constituency_level
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          id, name, type, electionDate, state, status, pollingUnitCount,
          constituency?.id ?? null,
          constituency?.code ?? null,
          constituency?.name ?? null,
          constituency?.level ?? null,
        ],
      );
      await populateElectionPollingUnits(client, id, coverage);
      if (constituency) {
        await client.query(
          `UPDATE tr_polling_units SET constituency_id=$1 WHERE election_id=$2`,
          [constituency.id, id],
        );
      }
    });
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    console.error('[trusted-results/elections POST]', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to create election' }, { status: 400 });
  }
}
