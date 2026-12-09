import { NextRequest, NextResponse } from 'next/server';
import { requireLiveMessagingSession } from '@/lib/messaging/auth';
import { pool } from '@/lib/messaging/service';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireLiveMessagingSession(req);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const result = await pool().query(
    `UPDATE tr_broadcast_deliveries d
        SET read_at=now()
       FROM tr_broadcasts b
      WHERE b.id=d.broadcast_id
        AND d.broadcast_id=$1 AND d.user_id=$2
        AND d.delivered_at IS NOT NULL
        AND (b.status='sent' OR (b.status='scheduled' AND b.scheduled_at<=now()))
      RETURNING read_at`,
    [id, auth.session.userId],
  );
  if (!result.rowCount) {
    return NextResponse.json({ error: 'Broadcast not found' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, readAt: result.rows[0].read_at });
}