/**
 * GET /api/trusted-results/wallet
 *
 * Returns the current session user's points balance and ledger history.
 * Balance is computed from all ledger entries (immutable ledger pattern).
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/trusted-results/session';
import { getPool } from '@/lib/trusted-results/db';
import { computeBalance, nairaValue, NAIRA_PER_POINT, MIN_REDEMPTION_POINTS } from '@/lib/trusted-results/rewards';

export async function GET(req: NextRequest): Promise<NextResponse> {
  const auth = requireRole(req, 'eyewitness');
  if (!auth.ok) return auth.response;
  const { session } = auth;

  try {
    const res = await getPool().query(
      `SELECT id, delta, reason, submission_id, redemption_id, created_at
       FROM tr_points_ledger
       WHERE user_id = $1
         AND EXISTS (
           SELECT 1 FROM tr_reporters
           WHERE id = $1 AND status = 'approved'
         )
       ORDER BY created_at ASC`,
      [session.userId],
    );

    const ledger = res.rows;
    const balance = computeBalance(ledger.map(r => r.delta));
    const redemptions = await getPool().query(
      `SELECT id,points,status,created_at
       FROM tr_redemptions
       WHERE user_id=$1
         AND EXISTS (
           SELECT 1 FROM tr_reporters
           WHERE id = $1 AND status = 'approved'
         )
       ORDER BY created_at DESC`,
      [session.userId],
    );
    const earned = ledger.filter(r => r.delta > 0 && r.reason !== 'redemption_refund');
    const lifetime = earned.reduce((sum, r) => sum + Number(r.delta), 0);
    const withdrawn = redemptions.rows
      .filter(r => r.status === 'paid')
      .reduce((sum, r) => sum + Number(r.points), 0);
    const pending = redemptions.rows
      .filter(r => r.status === 'pending' || r.status === 'approved')
      .reduce((sum, r) => sum + Number(r.points), 0);
    const byReason = (reason: string) => earned
      .filter(r => r.reason === reason).reduce((sum, r) => sum + Number(r.delta), 0);

    return NextResponse.json({
      userId: session.userId,
      balance,
      nairaEquivalent: nairaValue(balance),
      nairaPerPoint: NAIRA_PER_POINT,
      ledger,
      wallet: {
        available: balance,
        lifetime,
        withdrawn,
        pending,
        minWithdrawal: MIN_REDEMPTION_POINTS,
        payoutDestination: null,
        earnings: [
          { label: 'Approved EC8A forms', count: earned.filter(r => r.reason === 'ec8a_approval').length,
            points: byReason('ec8a_approval'), iconKey: 'pu_results' },
          { label: 'Approved BVAS evidence', count: earned.filter(r => r.reason === 'bvas_approval').length,
            points: byReason('bvas_approval'), iconKey: 'election' },
        ].filter(item => item.count > 0),
        transactions: ledger.slice().reverse().map(r => ({
          id: r.id,
          type: Number(r.delta) > 0 ? 'earn' : 'payout',
          title: r.reason === 'ec8a_approval' ? 'EC8A approved'
            : r.reason === 'bvas_approval' ? 'BVAS approved'
              : r.reason === 'redemption_refund' ? 'Redemption refund' : 'Redemption requested',
          detail: 'Recorded in the immutable points ledger',
          date: r.created_at,
          points: Math.abs(Number(r.delta)),
          status: 'completed',
        })),
      },
    });
  } catch (err) {
    console.error('[trusted-results/wallet GET] error:', err);
    return NextResponse.json({ error: 'Failed to fetch wallet' }, { status: 500 });
  }
}
