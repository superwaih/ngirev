/**
 * POST /api/trusted-results/redemptions
 *
 * Request a points redemption. Requires eyewitness role.
 * Body: { points: number }  – minimum 100, must not exceed available balance.
 *
 * On success:
 *   - Inserts redemption record (status = 'pending')
 *   - Immutably debits points from ledger (negative delta, reason = 'redemption_reserve')
 *
 * GET /api/trusted-results/redemptions
 *   Returns the user's own redemption requests.
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/trusted-results/session';
import { withTx } from '@/lib/trusted-results/db';
import { getPool } from '@/lib/trusted-results/db';
import { validateRedemption, computeBalance } from '@/lib/trusted-results/rewards';

export async function POST(req: NextRequest): Promise<NextResponse> {
  const auth = requireRole(req, 'eyewitness');
  if (!auth.ok) return auth.response;
  const { session } = auth;

  let body: { points?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const requestedPoints = Number(body.points);

  try {
    const result = await withTx(async client => {
      // Serialize balance-changing requests for this reporter.
      await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [session.userId]);
      const reporter = await client.query(
        `SELECT id FROM tr_reporters
         WHERE id = $1 AND status = 'approved'
         FOR SHARE`,
        [session.userId],
      );
      if (!reporter.rowCount) return { authError: true as const };
      const ledgerRes = await client.query(
        `SELECT delta FROM tr_points_ledger WHERE user_id = $1`,
        [session.userId],
      );
      const available = computeBalance(ledgerRes.rows.map((r: { delta: number }) => Number(r.delta)));
      const validation = validateRedemption(requestedPoints, available);
      if (!validation.valid) return { validationError: validation.reason };

      // Insert redemption
      const redRes = await client.query(
        `INSERT INTO tr_redemptions (user_id, points)
         VALUES ($1, $2)
         RETURNING id, points, naira_value, status, created_at`,
        [session.userId, requestedPoints],
      );
      const redemption = redRes.rows[0];

      // Immutable negative ledger entry to reserve points
      await client.query(
        `INSERT INTO tr_points_ledger (user_id, delta, reason, redemption_id)
         VALUES ($1, $2, 'redemption_reserve', $3)`,
        [session.userId, -requestedPoints, redemption.id],
      );

      return { redemption };
    });
    if ('authError' in result) {
      return NextResponse.json({ error: 'Eyewitness account is not approved' }, { status: 403 });
    }
    if ('validationError' in result) {
      return NextResponse.json({ error: result.validationError }, { status: 400 });
    }
    const redemption = result.redemption;

    return NextResponse.json(
      {
        id: redemption.id,
        points: redemption.points,
        nairaValue: redemption.naira_value,
        status: redemption.status,
        createdAt: redemption.created_at,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error('[trusted-results/redemptions POST] error:', err);
    return NextResponse.json({ error: 'Failed to create redemption request' }, { status: 500 });
  }
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const auth = requireRole(req, 'eyewitness');
  if (!auth.ok) return auth.response;
  const { session } = auth;

  try {
    const res = await getPool().query(
      `SELECT id, points, naira_value, status, payment_ref, admin_note, created_at, updated_at
       FROM tr_redemptions
       WHERE user_id = $1
         AND EXISTS (
           SELECT 1 FROM tr_reporters
           WHERE id = $1 AND status = 'approved'
         )
       ORDER BY created_at DESC`,
      [session.userId],
    );
    return NextResponse.json({ redemptions: res.rows });
  } catch (err) {
    console.error('[trusted-results/redemptions GET] error:', err);
    return NextResponse.json({ error: 'Failed to fetch redemptions' }, { status: 500 });
  }
}
