/**
 * POST /api/trusted-results/submissions/[id]/review
 *
 * Administrator or super-admin reviews a submission.
 * Body: { decision: "approved" | "rejected", reasonCode?: string, note?: string }
 *
 * On approval:
 *   - Idempotently creates exactly one points credit (150 EC8A + 50 when BVAS is attached;
 *     legacy standalone BVAS remains 50)
 *   - Creates one notification for the reporter
 *   - Enforces unique approved EC8A per election+PU (returns 409 on conflict)
 *
 * On rejection:
 *   - Requires controlled reasonCode
 *   - Creates notification, no points
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/trusted-results/session';
import { withTx } from '@/lib/trusted-results/db';
import { validateReview, type ReviewDecision } from '@/lib/trusted-results/review';
import { POINTS_BVAS, pointsForApproval, type FormType } from '@/lib/trusted-results/rewards';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const { id: submissionId } = await params;

  let body: { decision?: unknown; reasonCode?: unknown; note?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const validation = validateReview({
    decision: body.decision as ReviewDecision,
    reasonCode: body.reasonCode as string | undefined,
    note: body.note as string | undefined,
  });
  if (!validation.valid) {
    return NextResponse.json({ error: validation.reason }, { status: 400 });
  }

  try {
    const decision = body.decision as ReviewDecision;
    const { reasonCode, note } = validation;

    const result = await withTx(async client => {
      const subRes = await client.query(
        `SELECT s.id, s.reporter_id, s.form_type, s.status, s.election_id, s.polling_unit_id,
                EXISTS (
                  SELECT 1 FROM tr_submission_media m
                  WHERE m.submission_id = s.id AND m.evidence_type = 'BVAS'
                ) AS has_bvas
         FROM tr_submissions s WHERE s.id = $1 FOR UPDATE`,
        [submissionId],
      );
      if (subRes.rowCount === 0) return { kind: 'missing' as const };
      const sub = subRes.rows[0];
      if (sub.status === decision) return { kind: 'idempotent' as const };
      if (sub.status !== 'pending') return { kind: 'conflict' as const, status: sub.status };

      await client.query(
        `UPDATE tr_submissions SET status = $1, updated_at = NOW() WHERE id = $2`,
        [decision, submissionId],
      );

      // Insert review event
      await client.query(
        `INSERT INTO tr_review_events (submission_id, reviewer_id, decision, reason_code, note)
         VALUES ($1, $2, $3, $4, $5)`,
        [submissionId, session.userId, decision, reasonCode ?? null, note ?? null],
      );

      if (decision === 'approved') {
        // Legacy standalone BVAS rows retain their original reward. New EC8A
        // reports receive one combined credit when optional BVAS evidence exists.
        const pts = pointsForApproval(sub.form_type as FormType) +
          (sub.form_type === 'EC8A' && sub.has_bvas ? POINTS_BVAS : 0);

        const reason = sub.form_type === 'EC8A' ? 'ec8a_approval' : 'bvas_approval';
        await client.query(
          `INSERT INTO tr_points_ledger (user_id, delta, reason, submission_id)
           VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING`,
          [sub.reporter_id, pts, reason, submissionId],
        );

        // Notification for reporter
        await client.query(
          `INSERT INTO tr_notifications (user_id, type, submission_id, message)
           VALUES ($1, 'submission_approved', $2, $3) ON CONFLICT DO NOTHING`,
          [sub.reporter_id, submissionId,
            `Your ${sub.form_type} submission was approved. You earned ${pts} points!`],
        );
      } else {
        // Rejection notification
        await client.query(
          `INSERT INTO tr_notifications (user_id, type, submission_id, message)
           VALUES ($1, 'submission_rejected', $2, $3) ON CONFLICT DO NOTHING`,
          [sub.reporter_id, submissionId,
            `Your ${sub.form_type} submission was rejected (${reasonCode})${note ? ': ' + note : ''}.`],
        );
      }
      return { kind: 'done' as const };
    });

    if (result.kind === 'missing') return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
    if (result.kind === 'conflict') {
      return NextResponse.json({ error: `Submission is already ${result.status}` }, { status: 409 });
    }
    return NextResponse.json({ ok: true, decision, idempotent: result.kind === 'idempotent' });
  } catch (err: unknown) {
    // Unique constraint violation = one approved EC8A already exists for this election+PU
    const pgErr = err as { code?: string; constraint?: string };
    if (
      pgErr.code === '23505' &&
      pgErr.constraint === 'tr_submissions_one_approved_ec8a'
    ) {
      return NextResponse.json(
        { error: 'An approved EC8A already exists for this polling unit and election',
          conflict: 'An approved EC8A already exists for this polling unit and election' },
        { status: 409 },
      );
    }
    console.error('[trusted-results/submissions/review POST] error:', err);
    return NextResponse.json({ error: 'Failed to process review' }, { status: 500 });
  }
}
