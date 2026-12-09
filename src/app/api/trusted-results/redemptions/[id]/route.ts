/**
 * PATCH /api/trusted-results/redemptions/[id]
 *
 * Admin processes or rejects a redemption request.
 * Role required: administrator or super-admin
 *
 * Body: { status: "approved" | "paid" | "rejected", paymentRef?: string, adminNote?: string }
 *
 * On processed: sets status, stores paymentRef, creates notification.
 * On rejected:  sets status, refunds points once via immutable positive ledger entry,
 *               creates notification.
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/trusted-results/session';
import { withTx } from '@/lib/trusted-results/db';
import { nairaValue } from '@/lib/trusted-results/rewards';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;

  const { id: redemptionId } = await params;

  let body: { status?: unknown; paymentRef?: unknown; adminNote?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const newStatus = body.status as string;
  if (!['approved', 'paid', 'rejected'].includes(newStatus)) {
    return NextResponse.json(
      { error: "status must be 'approved', 'paid' or 'rejected'" },
      { status: 400 },
    );
  }
  try {
    const result = await withTx(async client => {
      const redRes = await client.query(
        `SELECT id, user_id, points, status FROM tr_redemptions WHERE id = $1 FOR UPDATE`,
        [redemptionId],
      );
      if (!redRes.rowCount) return { kind: 'missing' as const };
      const redemption = redRes.rows[0];
      if (redemption.status === newStatus) return { kind: 'idempotent' as const };
      const validTransition =
        (redemption.status === 'pending' && ['approved', 'rejected'].includes(newStatus)) ||
        (redemption.status === 'approved' && ['paid', 'rejected'].includes(newStatus));
      if (!validTransition) return { kind: 'conflict' as const, status: redemption.status };

      // Update redemption record
      await client.query(
        `UPDATE tr_redemptions
         SET status = $1, payment_ref = $2, admin_note = $3, updated_at = NOW()
         WHERE id = $4`,
        [
          newStatus,
          newStatus === 'paid' ? String(body.paymentRef ?? '').trim() || null : null,
          (body.adminNote as string) ?? null,
          redemptionId,
        ],
      );

      if (newStatus === 'rejected') {
        // Refund once: check no existing refund entry for this redemption
        await client.query(
          `INSERT INTO tr_points_ledger (user_id, delta, reason, redemption_id)
           VALUES ($1, $2, 'redemption_refund', $3) ON CONFLICT DO NOTHING`,
          [redemption.user_id, redemption.points, redemptionId],
        );
      }

      // Notification
      const notifType =
        newStatus === 'paid' ? 'redemption_paid'
          : newStatus === 'approved' ? 'redemption_approved' : 'redemption_rejected';
      const message =
        newStatus === 'paid'
          ? `Your redemption of ${redemption.points} points (₦${nairaValue(redemption.points).toFixed(2)}) has been marked paid.`
          : newStatus === 'approved'
            ? `Your redemption request for ${redemption.points} points was approved for manual payment.`
            : `Your redemption request for ${redemption.points} points was rejected. Points have been refunded.`;
      await client.query(
        `INSERT INTO tr_notifications (user_id, type, redemption_id, message)
         VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
        [redemption.user_id, notifType, redemptionId, message],
      );
      return { kind: 'done' as const };
    });
    if (result.kind === 'missing') return NextResponse.json({ error: 'Redemption not found' }, { status: 404 });
    if (result.kind === 'conflict') return NextResponse.json(
      { error: `Cannot change a ${result.status} redemption to ${newStatus}` }, { status: 409 },
    );
    return NextResponse.json({ ok: true, status: newStatus, idempotent: result.kind === 'idempotent' });
  } catch (err) {
    console.error('[trusted-results/redemptions/[id] PATCH] error:', err);
    return NextResponse.json({ error: 'Failed to update redemption' }, { status: 500 });
  }
}
