import { randomBytes, randomInt } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireLiveMessagingSession } from '@/lib/messaging/auth';
import { canAccess, pool } from '@/lib/messaging/service';
import { buildAgoraPublisherToken } from '@/lib/messaging/agora';

export async function POST(req: NextRequest) {
  const auth = await requireLiveMessagingSession(req); if (!auth.ok) return auth.response;
  const appId = process.env.AGORA_APP_ID, certificate = process.env.AGORA_APP_CERTIFICATE;
  if (!appId || !certificate) return NextResponse.json({ error: 'Agora calling is not configured' }, { status: 503 });
  let body: Record<string, unknown>; try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 }); }
  const conversationId = typeof body.conversationId === 'string' ? body.conversationId : '';
  const db = pool(); if (!await canAccess(db, conversationId, auth.session)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  let channel: string, callId: string;
  if (typeof body.callId === 'string') {
    const old = await db.query(`SELECT id,agora_channel FROM tr_calls WHERE id=$1 AND conversation_id=$2 AND status='active'`, [body.callId,conversationId]);
    if (!old.rowCount) return NextResponse.json({ error: 'Active call not found' }, { status: 404 });
    callId = old.rows[0].id; channel = old.rows[0].agora_channel;
  } else {
    channel = `tr_${conversationId.replaceAll('-','').slice(0,24)}_${randomBytes(8).toString('hex')}`;
    const call = await db.query(`INSERT INTO tr_calls(conversation_id,started_by,agora_channel,status) VALUES($1,$2,$3,'active') ON CONFLICT(conversation_id) WHERE status='active' DO UPDATE SET conversation_id=EXCLUDED.conversation_id RETURNING id,agora_channel`, [conversationId,auth.session.userId,channel]);
    callId = call.rows[0].id; channel = call.rows[0].agora_channel;
  }
  const uid = randomInt(1, 0x7fffffff);
  let generated: { token: string; expiresAt: number };
  try {
    generated = buildAgoraPublisherToken({ appId, certificate, channel, uid });
  } catch {
    return NextResponse.json({ error: 'Agora credentials are invalid' }, { status: 503 });
  }
  return NextResponse.json({ appId, token: generated.token, channel, uid, expiresAt: generated.expiresAt, callId });
}