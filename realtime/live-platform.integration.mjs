import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import pg from 'pg';
import { io } from 'socket.io-client';

const { Pool } = pg;
const require = createRequire(import.meta.url);
const { AccessToken, priviledges } = require('agora-token/src/AccessToken');
const APP_URL = process.env.MESSAGING_INTEGRATION_APP_URL || 'http://127.0.0.1:5000';
const ORIGIN = process.env.REPLIT_DEV_DOMAIN
  ? `https://${process.env.REPLIT_DEV_DOMAIN}`
  : new URL(APP_URL).origin;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const users = [];
const sockets = [];
const stamp = Date.now();

function sessionCookie(user) {
  const payload = Buffer.from(JSON.stringify({
    userId: user.id,
    role: 'subscriber',
    displayName: user.name,
    issuedAt: Math.floor(Date.now() / 1000),
  })).toString('base64url');
  const signature = createHmac('sha256', process.env.SESSION_SECRET)
    .update(payload)
    .digest('hex');
  return `tr_session=${payload}.${signature}`;
}

async function request(path, method, user, body) {
  const response = await fetch(`${APP_URL}${path}`, {
    method,
    headers: {
      cookie: sessionCookie(user),
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`${method} ${path} failed (${response.status}): ${payload.error || 'unknown error'}`);
  }
  return payload;
}

function connect(url, ticket) {
  return new Promise((resolve, reject) => {
    const socket = io(url, {
      auth: { ticket },
      transports: ['websocket'],
      reconnection: false,
      extraHeaders: { Origin: ORIGIN },
    });
    sockets.push(socket);
    const timer = setTimeout(() => reject(new Error('Socket connection timed out')), 8_000);
    socket.once('connect', () => {
      clearTimeout(timer);
      resolve(socket);
    });
    socket.once('connect_error', error => {
      clearTimeout(timer);
      reject(error);
    });
  });
}

function emitAck(socket, event, payload) {
  return new Promise((resolve, reject) => {
    socket.timeout(8_000).emit(event, payload, (error, response) => {
      if (error) reject(error);
      else if (!response?.ok) reject(new Error(`${event} failed: ${response?.error?.message || 'unknown error'}`));
      else resolve(response);
    });
  });
}

function nextEvent(socket, event, predicate = () => true) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, listener);
      reject(new Error(`${event} was not received`));
    }, 8_000);
    const listener = payload => {
      if (!predicate(payload)) return;
      clearTimeout(timer);
      socket.off(event, listener);
      resolve(payload);
    };
    socket.on(event, listener);
  });
}

function assertValidAgoraToken(result) {
  const decoded = new AccessToken();
  if (!decoded.fromString(result.token)) throw new Error('Agora token could not be decoded');
  const now = Math.floor(Date.now() / 1000);
  const expiry = decoded.messages[priviledges.kJoinChannel];
  if (
    !result.appId
    || result.token.slice(3, 35) !== result.appId
    || expiry !== result.expiresAt
    || expiry < now + 540
    || expiry > now + 660
    || decoded.messages[priviledges.kPublishAudioStream] !== expiry
    || decoded.messages[priviledges.kPublishVideoStream] !== expiry
  ) {
    throw new Error('Agora token was not valid for a ten-minute publisher session');
  }
}

async function createUser(label) {
  const result = await pool.query(
    `INSERT INTO tr_users(email,display_name,role,status,state,messaging_scope_verified_at)
     VALUES($1,$2,'subscriber','approved','Lagos',now()) RETURNING id`,
    [`live-${label.toLowerCase()}-${stamp}@example.invalid`, `Live ${label}`],
  );
  const user = { id: result.rows[0].id, name: `Live ${label}` };
  users.push(user);
  return user;
}

let failure;
try {
  if (!process.env.DATABASE_URL || !process.env.SESSION_SECRET) {
    throw new Error('DATABASE_URL and SESSION_SECRET are required');
  }
  const [a, b, c, d] = await Promise.all(
    ['A', 'B', 'C', 'D'].map(createUser),
  );
  const conversationAB = await request('/api/messages/conversations', 'POST', a, {
    kind: 'direct',
    memberIds: [b.id],
  });
  const conversationCD = await request('/api/messages/conversations', 'POST', c, {
    kind: 'direct',
    memberIds: [d.id],
  });
  const bootstrap = await request('/api/messages/bootstrap', 'GET', a);
  if (!bootstrap.realtimeUrl) throw new Error('Bootstrap did not provide a realtime URL');

  const ticketFor = async user => (await request('/api/messages/socket-ticket', 'POST', user)).ticket;
  const [ticketA, ticketB, ticketC] = await Promise.all([a, b, c].map(ticketFor));
  const socketB = await connect(bootstrap.realtimeUrl, ticketB);
  const socketC = await connect(bootstrap.realtimeUrl, ticketC);
  await emitAck(socketB, 'conversation:join', { conversationId: conversationAB.id });
  await emitAck(socketC, 'conversation:join', { conversationId: conversationCD.id });

  const unrelatedEvents = [];
  for (const event of ['presence:update', 'message:new', 'typing:update', 'receipt:update', 'call:invite']) {
    socketC.on(event, payload => {
      if (payload?.conversationId === conversationAB.id) unrelatedEvents.push({ event, payload });
    });
    socketB.on(event, payload => {
      if (payload?.conversationId === conversationCD.id) unrelatedEvents.push({ event, payload });
    });
  }
  const presence = nextEvent(socketB, 'presence:update', event => event.userId === a.id);
  const socketA = await connect(bootstrap.realtimeUrl, ticketA);
  await emitAck(socketA, 'conversation:join', { conversationId: conversationAB.id });
  const presenceEvent = await presence;
  if (presenceEvent.conversationId !== conversationAB.id) throw new Error('Presence was not conversation-scoped');

  const messageReceived = nextEvent(socketB, 'message:new');
  const sent = await emitAck(socketA, 'message:send', {
    conversationId: conversationAB.id,
    clientId: `live-${stamp}`,
    body: 'Room isolation check',
  });
  const message = await messageReceived;
  if (message.id !== sent.message.id) throw new Error('Message acknowledgement and event differed');
  await request(`/api/messages/conversations/${conversationAB.id}/read`, 'POST', a, {
    messageId: message.id,
  });
  const selfReceipt = await pool.query(
    `SELECT count(*)::int count FROM tr_message_receipts
      WHERE message_id=$1 AND user_id=$2`,
    [message.id, a.id],
  );
  if (selfReceipt.rows[0].count !== 0) throw new Error('Sender created a receipt for their own message');
  const beforeRecipientRead = await request(
    `/api/messages/conversations/${conversationAB.id}`,
    'GET',
    a,
  );
  if (beforeRecipientRead.messages.find(item => item.id === message.id)?.status !== 'sent') {
    throw new Error('Sender self-read incorrectly changed message status');
  }

  const typingReceived = nextEvent(socketB, 'typing:update');
  await emitAck(socketA, 'typing:update', {
    conversationId: conversationAB.id,
    isTyping: true,
  });
  await typingReceived;

  const receiptReceived = nextEvent(socketA, 'receipt:update');
  await emitAck(socketB, 'receipt:read', {
    conversationId: conversationAB.id,
    messageId: message.id,
  });
  const receipt = await receiptReceived;
  if (
    receipt.messageId !== message.id
    || receipt.userId !== b.id
    || receipt.conversationId !== conversationAB.id
    || !receipt.readAt
  ) {
    throw new Error('Receipt event did not use the UI-consumable DTO');
  }
  const afterRecipientRead = await request(
    `/api/messages/conversations/${conversationAB.id}`,
    'GET',
    a,
  );
  if (afterRecipientRead.messages.find(item => item.id === message.id)?.status !== 'read') {
    throw new Error('Recipient read did not change message status');
  }

  const httpFallbackReceived = nextEvent(
    socketC,
    'message:new',
    event => event.conversationId === conversationCD.id && event.body === 'HTTP fallback check',
  );
  const httpMessage = await request(
    `/api/messages/conversations/${conversationCD.id}/messages`,
    'POST',
    d,
    { body: 'HTTP fallback check', clientId: `http-${stamp}` },
  );
  const deliveredFallback = await httpFallbackReceived;
  if (deliveredFallback.id !== httpMessage.id) {
    throw new Error('HTTP fallback was not fanned out after commit');
  }

  await pool.query(
    `INSERT INTO tr_conversation_members(conversation_id,user_id,member_role)
     VALUES($1,$2,'member')
     ON CONFLICT(conversation_id,user_id)
     DO UPDATE SET member_role='member',left_at=NULL`,
    [conversationCD.id, a.id],
  );
  const reusedClientId = `cross-conversation-${stamp}`;
  const formerBody = `Former conversation body ${stamp}`;
  const formerMessageReceived = nextEvent(
    socketC,
    'message:new',
    event => event.conversationId === conversationCD.id && event.body === formerBody,
  );
  await request(
    `/api/messages/conversations/${conversationCD.id}/messages`,
    'POST',
    a,
    { body: formerBody, clientId: reusedClientId },
  );
  await formerMessageReceived;
  await pool.query(
    `UPDATE tr_conversation_members SET left_at=NOW()
      WHERE conversation_id=$1 AND user_id=$2`,
    [conversationCD.id, a.id],
  );
  const conflictResponse = await fetch(
    `${APP_URL}/api/messages/conversations/${conversationAB.id}/messages`,
    {
      method: 'POST',
      headers: {
        cookie: sessionCookie(a),
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        body: 'Must not replace or reveal the former message',
        clientId: reusedClientId,
      }),
    },
  );
  const conflictPayload = await conflictResponse.json().catch(() => ({}));
  if (
    conflictResponse.status !== 409
    || conflictPayload.error !== 'clientId was already used for another conversation'
    || JSON.stringify(conflictPayload).includes(formerBody)
  ) {
    throw new Error('Cross-conversation clientId reuse was not safely rejected');
  }

  const inviteReceived = nextEvent(socketB, 'call:invite');
  const callerToken = await request('/api/messages/agora-token', 'POST', a, {
    conversationId: conversationAB.id,
    role: 'voice',
  });
  assertValidAgoraToken(callerToken);
  const invited = await emitAck(socketA, 'call:invite', {
    conversationId: conversationAB.id,
    callType: 'audio',
  });
  const invite = await inviteReceived;
  if (invite.callId !== invited.call.callId) throw new Error('Call invite IDs differed');
  const answer = await request('/api/messages/agora-token', 'POST', b, {
    conversationId: conversationAB.id,
    role: 'voice',
    callId: invite.callId,
  });
  assertValidAgoraToken(answer);
  if (answer.callId !== invite.callId || answer.channel !== invite.channel || !answer.token) {
    throw new Error('Call answer did not join the invited channel');
  }
  if (callerToken.callId !== answer.callId || callerToken.channel !== answer.channel) {
    throw new Error('Caller and recipient did not receive the same active Agora call');
  }

  await new Promise(resolve => setTimeout(resolve, 500));
  if (unrelatedEvents.length) {
    throw new Error(`Unrelated conversation received ${unrelatedEvents[0].event}`);
  }
  console.log('Live messaging room isolation and call invite/answer: PASS');
} catch (error) {
  failure = error;
  console.error(`LIVE MESSAGING INTEGRATION FAILURE: ${error.message}`);
} finally {
  for (const socket of sockets) socket.disconnect();
  if (users.length) {
    const ids = users.map(user => user.id);
    await pool.query('DELETE FROM tr_conversations WHERE created_by=ANY($1::uuid[])', [ids]);
    await pool.query('DELETE FROM tr_users WHERE id=ANY($1::uuid[])', [ids]);
  }
  await pool.end();
}
if (failure) process.exit(1);