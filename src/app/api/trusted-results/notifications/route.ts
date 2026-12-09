/**
 * GET /api/trusted-results/notifications
 *
 * Returns notifications for the current session user.
 * Optional: ?unread=1 to filter unread only.
 *
 * PATCH /api/trusted-results/notifications
 * Body: { ids: string[] } – marks given notifications as read.
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireSession } from '@/lib/trusted-results/session';
import { getPool } from '@/lib/trusted-results/db';
import {
  serializeNotification,
  type NotificationRow,
} from '@/lib/trusted-results/notifications';

export async function GET(req: NextRequest): Promise<NextResponse> {
  const auth = requireSession(req);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  const { searchParams } = new URL(req.url);
  const unreadOnly = searchParams.get('unread') === '1';

  try {
    const query = unreadOnly
      ? `SELECT id, type, submission_id, redemption_id, message, read_at, created_at
         FROM tr_notifications
         WHERE user_id = $1
           AND read_at IS NULL
           AND EXISTS (
             SELECT 1 FROM tr_reporters
             WHERE id = $1 AND status = 'approved'
           )
         ORDER BY created_at DESC LIMIT 100`
      : `SELECT id, type, submission_id, redemption_id, message, read_at, created_at
         FROM tr_notifications
         WHERE user_id = $1
           AND EXISTS (
             SELECT 1 FROM tr_reporters
             WHERE id = $1 AND status = 'approved'
           )
         ORDER BY created_at DESC LIMIT 100`;

    const res = await getPool().query(query, [session.userId]);
    return NextResponse.json({
      notifications: (res.rows as NotificationRow[]).map(serializeNotification),
    });
  } catch (err) {
    console.error('[trusted-results/notifications GET] error:', err);
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest): Promise<NextResponse> {
  const auth = requireSession(req);
  if (!auth.ok) return auth.response;
  const { session } = auth;

  let body: { ids?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!Array.isArray(body.ids) || body.ids.length === 0) {
    return NextResponse.json({ error: 'ids must be a non-empty array' }, { status: 400 });
  }

  try {
    await getPool().query(
      `UPDATE tr_notifications
       SET read_at = NOW()
       WHERE id = ANY($1::uuid[])
         AND user_id = $2
         AND read_at IS NULL
         AND EXISTS (
           SELECT 1 FROM tr_reporters
           WHERE id = $2 AND status = 'approved'
         )`,
      [body.ids, session.userId],
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[trusted-results/notifications PATCH] error:', err);
    return NextResponse.json({ error: 'Failed to update notifications' }, { status: 500 });
  }
}
