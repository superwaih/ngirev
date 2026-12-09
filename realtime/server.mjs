import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import pg from 'pg';
import { createAdapter } from '@socket.io/postgres-adapter';
import { MessagingRepository } from './db.mjs';
import { adminRoom, conversationRoom, isUuid, socketError, validClientId, validMessageBody } from './helpers.mjs';
import { FixedWindowRateLimiter } from './rate-limiter.mjs';
import { verifySocketTicket } from './ticket.mjs';

const { Pool } = pg;
const PORT = Number.parseInt(process.env.PORT ?? '3001', 10);

function configuration(env = process.env) {
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is required');
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 8) throw new Error('SESSION_SECRET is required');
  const origins = (env.SOCKET_ALLOWED_ORIGINS ?? '').split(',').map((origin) => origin.trim()).filter(Boolean);
  if (!origins.length) throw new Error('SOCKET_ALLOWED_ORIGINS is required');
  return { origins, secret: env.MESSAGING_SOCKET_SECRET || env.SESSION_SECRET };
}

function acknowledge(ack, payload) {
  if (typeof ack === 'function') ack(payload);
}

export function emitPresence(io, conversationIds, event) {
  for (const conversationId of conversationIds) {
    io.to(conversationRoom(conversationId)).emit('presence:update', { ...event, conversationId });
  }
}

export function createRealtimeService({ env = process.env } = {}) {
  const config = configuration(env);
  const pool = new Pool({ connectionString: env.DATABASE_URL, ssl: env.PGSSLMODE === 'disable' ? false : undefined });
  const repository = new MessagingRepository(pool);
  let notificationClient;
  // Required by the official PostgreSQL adapter for payloads above NOTIFY's
  // size limit. It is adapter infrastructure, not application state.
  const server = http.createServer((request, response) => {
    if (request.method === 'GET' && request.url === '/healthz') {
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ ok: true }));
      return;
    }
    response.writeHead(404).end();
  });
  const io = new Server(server, {
    cors: { origin: config.origins, methods: ['GET', 'POST'], credentials: true },
    connectionStateRecovery: { maxDisconnectionDuration: 120_000, skipMiddlewares: false },
    maxHttpBufferSize: 16 * 1024,
  });
  io.adapter(createAdapter(pool));
  const ready = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS socket_io_attachments (
        id bigserial UNIQUE,
        created_at timestamptz DEFAULT NOW(),
        payload bytea
      )
    `);
    notificationClient = await pool.connect();
    notificationClient.on('notification', async notification => {
      if (notification.channel !== 'tr_message_created' || !notification.payload) return;
      try {
        const event = JSON.parse(notification.payload);
        if (!isUuid(event.messageId) || !isUuid(event.conversationId)) return;
        const message = await repository.messageById(event.messageId, event.conversationId);
        if (!message) return;
        io.to(conversationRoom(event.conversationId)).emit('message:new', message);
        io.to(adminRoom(event.conversationId)).emit('message:new', message);
      } catch {
        // Ignore malformed or stale notifications; PostgreSQL remains authoritative.
      }
    });
    await notificationClient.query('LISTEN tr_message_created');
  })();
  const sendLimit = new FixedWindowRateLimiter({ limit: 30, windowMs: 60_000 });
  const typingLimit = new FixedWindowRateLimiter({ limit: 20, windowMs: 10_000 });
  const presence = new Map();
  let broadcastTimer;

  async function deliverDueBroadcasts() {
    const { rows } = await pool.query(`
      WITH due AS (
        UPDATE tr_broadcasts
           SET status='sent'
         WHERE status='scheduled' AND scheduled_at<=NOW()
         RETURNING id
       ), deliveries AS (
        UPDATE tr_broadcast_deliveries d
           SET delivered_at=NOW()
          FROM tr_broadcasts b,tr_users u
         WHERE b.id=d.broadcast_id
           AND u.id=d.user_id
           AND u.status='approved'
           AND (u.role<>'subscriber' OR u.messaging_scope_verified_at IS NOT NULL)
           AND d.delivered_at IS NULL
           AND b.status='sent'
         RETURNING d.user_id,d.broadcast_id
      )
      SELECT d.user_id,b.id,b.title,b.body,b.created_at
        FROM deliveries d
        JOIN tr_broadcasts b ON b.id=d.broadcast_id
    `);
    for (const row of rows) {
      io.to(`user:${row.user_id}`).emit('broadcast:new', {
        id: row.id,
        title: row.title,
        body: row.body,
        createdAt: row.created_at,
      });
    }
  }

  io.use(async (socket, next) => {
    const ticket = verifySocketTicket(socket.handshake.auth?.ticket, config.secret);
    if (!ticket) return next(new Error('unauthorized'));
    try {
      const identity = await repository.authorizeIdentity(ticket);
      if (!identity) return next(new Error('unauthorized'));
      socket.data.identity = ticket;
      next();
    } catch {
      next(new Error('authorization unavailable'));
    }
  });

  io.on('connection', async (socket) => {
    const identity = socket.data.identity;
    let presenceConversationIds;
    try {
      presenceConversationIds = await repository.authorizedConversationIds(identity);
    } catch {
      socket.disconnect(true);
      return;
    }
    socket.join(`user:${identity.userId}`);
    const connections = (presence.get(identity.userId) ?? 0) + 1;
    presence.set(identity.userId, connections);
    emitPresence(io, presenceConversationIds, { userId: identity.userId, online: true });

    const requireConversation = async (payload) => {
      const conversationId = payload?.conversationId;
      if (!isUuid(conversationId)) throw Object.assign(new Error('Invalid conversation'), { code: 'INVALID_INPUT' });
      await repository.assertMember(conversationId, identity);
      return conversationId;
    };
    const guarded = (handler) => async (payload, ack) => {
      try { await handler(payload, ack); } catch (error) {
        const code = ['FORBIDDEN', 'IDEMPOTENCY_CONFLICT', 'INVALID_REPLY'].includes(error.code) ? error.code : 'REQUEST_FAILED';
        acknowledge(ack, socketError(code, error.message || 'Request failed'));
      }
    };

    socket.on('conversation:join', guarded(async (payload, ack) => {
      const conversationId = await requireConversation(payload);
      socket.join(conversationRoom(conversationId));
      acknowledge(ack, { ok: true });
    }));
    socket.on('message:send', guarded(async (payload, ack) => {
      const conversationId = await requireConversation(payload);
      if (!validMessageBody(payload?.body) || !validClientId(payload?.clientId) || (payload.replyToId && !isUuid(payload.replyToId))) {
        return acknowledge(ack, socketError('INVALID_INPUT', 'Invalid message'));
      }
      if (!sendLimit.take(identity.userId).allowed) return acknowledge(ack, socketError('RATE_LIMITED', 'Too many messages'));
      const { message, created } = await repository.insertMessage({ conversationId, senderId: identity.userId, body: payload.body, clientId: payload.clientId, replyToId: payload.replyToId });
      if (created) {
        io.to(conversationRoom(conversationId)).emit('message:new', message);
        io.to(adminRoom(conversationId)).emit('message:new', message);
      }
      acknowledge(ack, { ok: true, message });
    }));
    socket.on('receipt:read', guarded(async (payload, ack) => {
      const conversationId = await requireConversation(payload);
      if (!isUuid(payload?.messageId)) return acknowledge(ack, socketError('INVALID_INPUT', 'Invalid message'));
      const receipt = await repository.markRead({ conversationId, userId: identity.userId, messageId: payload.messageId });
      if (!receipt) return acknowledge(ack, socketError('NOT_FOUND', 'Message not found'));
      const receiptEvent = { ...receipt, conversationId };
      io.to(conversationRoom(conversationId)).emit('receipt:update', receiptEvent);
      io.to(adminRoom(conversationId)).emit('receipt:update', receiptEvent);
      acknowledge(ack, { ok: true, receipt });
    }));
    socket.on('typing:update', guarded(async (payload, ack) => {
      const conversationId = await requireConversation(payload);
      if (typeof payload?.isTyping !== 'boolean') return acknowledge(ack, socketError('INVALID_INPUT', 'Invalid typing state'));
      if (!typingLimit.take(identity.userId).allowed) return acknowledge(ack, socketError('RATE_LIMITED', 'Too many typing updates'));
      socket.to(conversationRoom(conversationId)).emit('typing:update', { conversationId, userId: identity.userId, isTyping: payload.isTyping });
      acknowledge(ack, { ok: true });
    }));
    socket.on('call:invite', guarded(async (payload, ack) => {
      const conversationId = await requireConversation(payload);
      if (!['audio', 'video'].includes(payload?.callType)) return acknowledge(ack, socketError('INVALID_INPUT', 'Invalid call type'));
      const call = await repository.createCall({ conversationId, callerId: identity.userId, agoraChannel: `tr-call-${randomUUID()}` });
      const callEvent = {
        id: call.id,
        callId: call.id,
        conversationId: call.conversation_id,
        startedBy: call.started_by,
        channel: call.agora_channel,
        status: call.status,
        startedAt: call.started_at,
        callType: payload.callType,
      };
      socket.to(conversationRoom(conversationId)).emit('call:invite', callEvent);
      io.to(adminRoom(conversationId)).emit('call:invite', callEvent);
      acknowledge(ack, { ok: true, call: callEvent });
    }));
    socket.on('call:update', guarded(async (payload, ack) => {
      const conversationId = await requireConversation(payload);
      if (!isUuid(payload?.callId) || payload?.status !== 'ended') return acknowledge(ack, socketError('INVALID_INPUT', 'Invalid call update'));
      const call = await repository.updateCall({ callId: payload.callId, conversationId, userId: identity.userId, status: payload.status });
      if (!call) return acknowledge(ack, socketError('NOT_FOUND', 'Call not found'));
      io.to(conversationRoom(conversationId)).emit('call:update', call);
      io.to(adminRoom(conversationId)).emit('call:update', call);
      acknowledge(ack, { ok: true, call });
    }));
    socket.on('admin:monitor', guarded(async (payload, ack) => {
      if (!(await repository.isSuperAdmin(identity.userId))) throw Object.assign(new Error('Super-admin access required'), { code: 'FORBIDDEN' });
      if (!isUuid(payload?.conversationId)) return acknowledge(ack, socketError('INVALID_INPUT', 'Invalid conversation'));
      await repository.auditInspection({ conversationId: payload.conversationId, actorId: identity.userId, source: 'realtime_monitor' });
      socket.join(adminRoom(payload.conversationId));
      acknowledge(ack, { ok: true });
    }));
    socket.on('disconnect', () => {
      const count = (presence.get(identity.userId) ?? 1) - 1;
      if (count <= 0) {
        presence.delete(identity.userId);
        emitPresence(io, presenceConversationIds, { userId: identity.userId, online: false });
      } else presence.set(identity.userId, count);
    });
  });

  ready.then(() => {
    deliverDueBroadcasts().catch(() => undefined);
    broadcastTimer = setInterval(() => deliverDueBroadcasts().catch(() => undefined), 5_000);
  });

  return { server, io, pool, ready, async close() {
    if (broadcastTimer) clearInterval(broadcastTimer);
    if (notificationClient) {
      await notificationClient.query('UNLISTEN tr_message_created').catch(() => undefined);
      notificationClient.release();
      notificationClient = undefined;
    }
    await new Promise((resolve) => io.close(resolve));
    if (server.listening) await new Promise((resolve) => server.close(resolve));
    await pool.end();
  } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const service = createRealtimeService();
  service.ready.then(() => {
    service.server.listen(PORT, () => console.info(`realtime service listening on ${PORT}`));
  }).catch(() => {
    console.error('realtime service database initialization failed');
    process.exitCode = 1;
  });
  let stopping = false;
  async function shutdown() {
    if (stopping) return;
    stopping = true;
    try { await service.close(); process.exitCode = 0; } catch { process.exitCode = 1; }
  }
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}