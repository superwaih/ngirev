import { NextRequest, NextResponse } from 'next/server';
import { withTx } from '@/lib/trusted-results/db';
import { requireRole } from '@/lib/trusted-results/session';

const STATUSES = new Set(['pending', 'approved', 'rejected']);

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  const auth = requireRole(req, 'administrator', 'super-admin');
  if (!auth.ok) return auth.response;
  const { id } = await params;
  let body: {
    status?: unknown;
    decision?: unknown;
    action?: unknown;
    reason?: unknown;
    rejectionReason?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const requested = typeof body.status === 'string'
    ? body.status
    : typeof body.decision === 'string'
      ? body.decision
      : typeof body.action === 'string'
        ? body.action
        : '';
  const status = requested === 'approve' ? 'approved'
    : requested === 'reject' ? 'rejected'
      : requested === 'reopen' ? 'pending'
        : requested;
  const reasonValue = body.rejectionReason ?? body.reason;
  const reason = typeof reasonValue === 'string' ? reasonValue.trim() : '';
  if (!STATUSES.has(status)) {
    return NextResponse.json(
      { error: 'status must be pending, approved or rejected' },
      { status: 400 },
    );
  }
  if (status === 'rejected' && (reason.length < 3 || reason.length > 500)) {
    return NextResponse.json(
      { error: 'A rejection reason between 3 and 500 characters is required' },
      { status: 400 },
    );
  }
  if (reason.length > 500) {
    return NextResponse.json({ error: 'reason must not exceed 500 characters' }, { status: 400 });
  }

  try {
    const result = await withTx(async client => {
      const locked = await client.query(
        'SELECT status FROM tr_incidents WHERE id = $1 FOR UPDATE',
        [id],
      );
      if (!locked.rowCount) return { kind: 'missing' as const };
      const fromStatus = locked.rows[0].status as string;
      if (fromStatus === status) return { kind: 'unchanged' as const, status };
      const validTransition = fromStatus === 'pending'
        ? status === 'approved' || status === 'rejected'
        : status === 'pending';
      if (!validTransition) {
        return { kind: 'conflict' as const, status: fromStatus };
      }
      const updated = await client.query(
        `UPDATE tr_incidents
         SET status = $1,
             rejection_reason = CASE WHEN $1 = 'rejected' THEN $2 ELSE NULL END,
             reviewed_by = $3, reviewed_at = NOW(), updated_at = NOW()
         WHERE id = $4
         RETURNING status, reviewed_at, updated_at`,
        [status, reason || null, auth.session.userId, id],
      );
      await client.query(
        `INSERT INTO tr_incident_review_events
            (incident_id, actor_id, actor_name, from_status, to_status, reason)
          VALUES ($1,$2,$3,$4,$5,$6)`,
         [id, auth.session.userId, auth.session.displayName, fromStatus, status, reason || null],
      );
      return { kind: 'updated' as const, row: updated.rows[0] };
    });
    if (result.kind === 'missing') {
      return NextResponse.json({ error: 'Incident not found' }, { status: 404 });
    }
    if (result.kind === 'conflict') {
      return NextResponse.json(
        { error: `Incident is already ${result.status}; reopen it to pending first` },
        { status: 409 },
      );
    }
    if (result.kind === 'unchanged') {
      return NextResponse.json({ id, status: result.status, unchanged: true });
    }
    return NextResponse.json({
      id,
      status: result.row.status,
      reviewedAt: result.row.reviewed_at,
      updatedAt: result.row.updated_at,
    });
  } catch (error) {
    console.error('[trusted-results/incidents/review PATCH] error:', error);
    return NextResponse.json({ error: 'Failed to review incident' }, { status: 500 });
  }
}