import { NextRequest, NextResponse } from 'next/server';
import { requireLiveMessagingSession } from '@/lib/messaging/auth'; import { canAccess, pool } from '@/lib/messaging/service';
export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
 const { id } = await context.params; const a = await requireLiveMessagingSession(req); if (!a.ok) return a.response; const db = pool();
 const r = await db.query('SELECT conversation_id FROM tr_messages WHERE id=$1', [id]);
 if (!r.rowCount || !await canAccess(db, r.rows[0].conversation_id, a.session)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
 await db.query(`INSERT INTO tr_message_receipts(message_id,user_id,received_at,read_at) SELECT id,$2,now(),now() FROM tr_messages WHERE id=$1 AND sender_id<>$2 ON CONFLICT(message_id,user_id) DO UPDATE SET received_at=COALESCE(tr_message_receipts.received_at,now()),read_at=now()`, [id,a.session.userId]);
 return NextResponse.json({ ok: true });
}