import { NextRequest, NextResponse } from 'next/server';
import { requireLiveMessagingSession } from '@/lib/messaging/auth';
import {
  canAccess,
  messageJson,
  pool,
  scopesOverlap,
  userScopes,
} from '@/lib/messaging/service';
import { withTx } from '@/lib/trusted-results/db';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function membershipRole(conversationId: string, userId: string) {
  const result = await pool().query(
    `SELECT member_role
       FROM tr_conversation_members
      WHERE conversation_id=$1 AND user_id=$2 AND left_at IS NULL`,
    [conversationId, userId],
  );
  return String(result.rows[0]?.member_role ?? '');
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const auth = await requireLiveMessagingSession(req);
  if (!auth.ok) return auth.response;
  const db = pool();
  if (!(await canAccess(db, id, auth.session))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  try {
    const conversationResult = await db.query(
      `SELECT c.*,
          COALESCE((
            SELECT json_agg(json_build_object(
              'id',u.id,'displayName',u.display_name,'name',u.display_name,
              'role',m.member_role,'status',u.status
            ) ORDER BY m.joined_at)
            FROM tr_conversation_members m
            JOIN tr_users u ON u.id=m.user_id
            WHERE m.conversation_id=c.id AND m.left_at IS NULL
          ),'[]') members
       FROM tr_conversations c
       WHERE c.id=$1`,
      [id],
    );
    if (!conversationResult.rowCount) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
    const messageResult = await db.query(
      `SELECT m.*,u.display_name,u.role,
          CASE WHEN reply.id IS NULL THEN NULL ELSE json_build_object(
            'id',reply.id,'body',reply.body,'senderName',reply_user.display_name
          ) END reply_to,
          COALESCE((
            SELECT jsonb_object_agg(counts.emoji,counts.total)
            FROM (
              SELECT emoji,count(*)::int total
              FROM tr_message_reactions
              WHERE message_id=m.id
              GROUP BY emoji
            ) counts
          ),'{}'::jsonb) reactions,
          COALESCE((
            SELECT json_agg(json_build_object(
              'userId',mr.user_id,'receivedAt',mr.received_at,'readAt',mr.read_at
            ))
            FROM tr_message_receipts mr
             WHERE mr.message_id=m.id AND mr.user_id<>m.sender_id
          ),'[]') receipts,
          (
            SELECT json_build_object(
              'id',ma.id,'name',ma.filename,'type',ma.mime_type,
              'url','/api/messages/attachments/' || ma.id
            )
            FROM tr_message_attachments ma
            WHERE ma.message_id=m.id
            ORDER BY ma.created_at
            LIMIT 1
          ) attachment,
          CASE
            WHEN EXISTS (SELECT 1 FROM tr_message_receipts r WHERE r.message_id=m.id AND r.user_id<>m.sender_id AND r.read_at IS NOT NULL) THEN 'read'
            WHEN EXISTS (SELECT 1 FROM tr_message_receipts r WHERE r.message_id=m.id AND r.user_id<>m.sender_id AND r.received_at IS NOT NULL) THEN 'delivered'
            ELSE 'sent'
          END message_status
       FROM tr_messages m
       JOIN tr_users u ON u.id=m.sender_id
        LEFT JOIN tr_messages reply ON reply.id=m.reply_to_id
          AND reply.conversation_id=m.conversation_id
       LEFT JOIN tr_users reply_user ON reply_user.id=reply.sender_id
       WHERE m.conversation_id=$1
       ORDER BY m.created_at
       LIMIT 500`,
      [id],
    );
    const calls = await db.query(
      `SELECT id,status,started_at "startedAt",ended_at "endedAt",started_by "startedBy"
       FROM tr_calls WHERE conversation_id=$1 ORDER BY started_at DESC LIMIT 100`,
      [id],
    );
    const raw = conversationResult.rows[0];
    const members = raw.members as Array<Record<string, unknown>>;
    const other = members.find((member) => String(member.id) !== auth.session.userId);
    const conversation = {
      id: raw.id,
      type: raw.type,
      kind: raw.type === 'group' ? 'group' : 'direct',
      title: raw.title || (raw.type === 'direct' ? other?.displayName : 'Conversation'),
      description: raw.description,
      status: raw.status,
      state: raw.state,
      lga: raw.lga,
      ward: raw.ward,
      geography: [raw.ward, raw.lga, raw.state].filter(Boolean).join(', '),
      electionId: raw.election_id,
      members,
      memberCount: members.length,
      canManage: auth.session.role === 'super-admin'
        || ['owner', 'admin'].includes(await membershipRole(id, auth.session.userId)),
      calls: calls.rows,
    };
    const messages = messageResult.rows.map(messageJson);
    if (auth.session.role === 'super-admin') {
      await db.query(
        `INSERT INTO tr_moderation_audit(actor_id,conversation_id,action,detail)
         VALUES($1,$2,'inspect_conversation',$3::jsonb)`,
        [auth.session.userId, id, JSON.stringify({ source: 'http_inspector' })],
      );
    }
    return NextResponse.json({ conversation, messages });
  } catch (error) {
    console.error('[messages/conversation:get]', error);
    return NextResponse.json({ error: 'Conversation is unavailable' }, { status: 503 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const auth = await requireLiveMessagingSession(req);
  if (!auth.ok) return auth.response;
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }
  const action = String(body.action ?? '');
  const isSuperAdmin = auth.session.role === 'super-admin';
  const ownerOnly = new Set(['promote', 'demote']);
  const superOnly = new Set(['suspend_user', 'remove_message', 'close', 'close_group']);
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : '';
  if (superOnly.has(action) && reason.length < 3) {
    return NextResponse.json({ error: 'A moderation reason is required' }, { status: 400 });
  }
  const targetUserId = typeof body.userId === 'string' && UUID.test(body.userId)
    ? body.userId
    : null;
  const memberIds = Array.isArray(body.memberIds)
    ? [...new Set(body.memberIds.filter((value): value is string =>
      typeof value === 'string' && UUID.test(value),
    ))].slice(0, 99)
    : [];
  try {
    await withTx(async (db) => {
      if (!(await canAccess(db, id, auth.session))) {
        throw Object.assign(new Error('Forbidden'), { code: 'FORBIDDEN' });
      }
      const liveMembership = isSuperAdmin
        ? { rows: [{ member_role: 'owner' }] }
        : await db.query(
          `SELECT member_role FROM tr_conversation_members
           WHERE conversation_id=$1 AND user_id=$2 AND left_at IS NULL`,
          [id, auth.session.userId],
        );
      const actorRole = String(liveMembership.rows[0]?.member_role ?? '');
      const isManager = isSuperAdmin || actorRole === 'owner' || actorRole === 'admin';
      if (
        (!isManager && action !== 'leave')
        || (ownerOnly.has(action) && !isSuperAdmin && actorRole !== 'owner')
        || (superOnly.has(action) && !isSuperAdmin)
      ) {
        throw Object.assign(new Error('Forbidden'), { code: 'FORBIDDEN' });
      }
      if (action === 'rename') {
        const title = String(body.name ?? body.title ?? '').trim();
        if (!title || title.length > 160) throw new Error('Invalid title');
        await db.query(
          `UPDATE tr_conversations SET title=$2,updated_at=now()
           WHERE id=$1 AND type IN ('group','channel')`,
          [id, title],
        );
      } else if (action === 'add_members') {
        if (!memberIds.length) throw new Error('No members supplied');
        const conversation = await db.query(
          'SELECT state,lga,ward FROM tr_conversations WHERE id=$1',
          [id],
        );
        for (const userId of memberIds) {
          const scopes = await userScopes(db, userId);
          if (!scopes.some((scope) => scopesOverlap(scope, conversation.rows[0]))) {
            throw new Error('Member geography does not overlap');
          }
          await db.query(
            `INSERT INTO tr_conversation_members(conversation_id,user_id,member_role)
             VALUES($1,$2,'member')
             ON CONFLICT(conversation_id,user_id)
             DO UPDATE SET left_at=NULL,joined_at=now(),member_role='member'`,
            [id, userId],
          );
        }
      } else if (action === 'remove_member') {
        if (!targetUserId) throw new Error('Invalid member');
        const targetRole = await membershipRole(id, targetUserId);
        if (targetRole === 'owner' && !isSuperAdmin) throw new Error('Owner cannot be removed');
        await db.query(
          `UPDATE tr_conversation_members SET left_at=now()
           WHERE conversation_id=$1 AND user_id=$2`,
          [id, targetUserId],
        );
      } else if (action === 'promote' || action === 'demote') {
        if (!targetUserId) throw new Error('Invalid member');
        await db.query(
          `UPDATE tr_conversation_members
           SET member_role=$3
           WHERE conversation_id=$1 AND user_id=$2 AND left_at IS NULL
             AND member_role<>'owner'`,
          [id, targetUserId, action === 'promote' ? 'admin' : 'member'],
        );
      } else if (action === 'leave') {
        if (actorRole === 'owner') {
          const successor = await db.query(
            `SELECT user_id FROM tr_conversation_members
             WHERE conversation_id=$1 AND user_id<>$2 AND left_at IS NULL
             ORDER BY CASE member_role WHEN 'admin' THEN 0 ELSE 1 END,joined_at
             LIMIT 1`,
            [id, auth.session.userId],
          );
          if (!successor.rowCount) throw new Error('Transfer ownership before leaving');
          await db.query(
            `UPDATE tr_conversation_members SET member_role='owner'
             WHERE conversation_id=$1 AND user_id=$2`,
            [id, successor.rows[0].user_id],
          );
        }
        await db.query(
          `UPDATE tr_conversation_members SET left_at=now()
           WHERE conversation_id=$1 AND user_id=$2`,
          [id, auth.session.userId],
        );
      } else if (action === 'remove_message') {
        if (typeof body.messageId !== 'string' || !UUID.test(body.messageId)) {
          throw new Error('Invalid message');
        }
        await db.query(
          `UPDATE tr_messages SET removed_at=now(),body=''
           WHERE id=$1 AND conversation_id=$2`,
          [body.messageId, id],
        );
      } else if (action === 'suspend_user') {
        if (!targetUserId) throw new Error('Invalid user');
        await db.query(`UPDATE tr_users SET status='suspended' WHERE id=$1`, [targetUserId]);
      } else if (action === 'close' || action === 'close_group') {
        await db.query(`UPDATE tr_conversations SET status='closed' WHERE id=$1`, [id]);
      } else {
        throw new Error('Unknown action');
      }
      if (isSuperAdmin) {
        await db.query(
          `INSERT INTO tr_moderation_audit(
             actor_id,target_user_id,conversation_id,message_id,action,detail
           ) VALUES($1,$2,$3,$4,$5,$6)`,
          [
            auth.session.userId,
            targetUserId,
            id,
            typeof body.messageId === 'string' && UUID.test(body.messageId) ? body.messageId : null,
            action,
            JSON.stringify({ reason }),
          ],
        );
      }
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[messages/conversation:patch]', error);
    const forbidden = error instanceof Error && 'code' in error && error.code === 'FORBIDDEN';
    return NextResponse.json(
      { error: forbidden ? 'Forbidden' : 'Invalid or failed action' },
      { status: forbidden ? 403 : 400 },
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const auth = await requireLiveMessagingSession(req);
  if (!auth.ok) return auth.response;
  if (auth.session.role !== 'super-admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'A moderation reason is required' }, { status: 400 });
  }
  const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : '';
  if (reason.length < 3) {
    return NextResponse.json({ error: 'A moderation reason is required' }, { status: 400 });
  }
  await withTx(async (db) => {
    await db.query(`UPDATE tr_conversations SET status='closed' WHERE id=$1`, [id]);
    await db.query(
      `INSERT INTO tr_moderation_audit(actor_id,conversation_id,action,detail)
       VALUES($1,$2,'delete_conversation',$3::jsonb)`,
      [auth.session.userId, id, JSON.stringify({ reason })],
    );
  });
  return NextResponse.json({ ok: true });
}