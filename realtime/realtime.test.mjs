import assert from 'node:assert/strict';
import test from 'node:test';
import { FixedWindowRateLimiter } from './rate-limiter.mjs';
import { conversationRoom, isUuid, validClientId, validMessageBody } from './helpers.mjs';
import { signTicketPayload, verifySocketTicket } from './ticket.mjs';
import { MessagingRepository } from './db.mjs';
import { emitPresence } from './server.mjs';

const secret = 'this-is-a-test-secret-at-least-eight-chars';
const payload = { userId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', role: 'subscriber', displayName: 'Ada', exp: 200, nonce: '1234567890abcdef' };
const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');

test('verifies valid short-lived socket tickets', () => {
  const ticket = `${encoded}.${signTicketPayload(encoded, secret)}`;
  assert.deepEqual(verifySocketTicket(ticket, secret, 100), payload);
});
test('rejects expired and tampered socket tickets', () => {
  assert.equal(verifySocketTicket(`${encoded}.${signTicketPayload(encoded, secret)}`, secret, 200), null);
  assert.equal(verifySocketTicket(`${encoded}.0${signTicketPayload(encoded, secret).slice(1)}`, secret, 100), null);
});
test('rate limiter resets its fixed window', () => {
  let now = 0;
  const limiter = new FixedWindowRateLimiter({ limit: 2, windowMs: 100, now: () => now });
  assert.equal(limiter.take('u').allowed, true);
  assert.equal(limiter.take('u').allowed, true);
  assert.equal(limiter.take('u').allowed, false);
  now = 100;
  assert.equal(limiter.take('u').allowed, true);
});
test('room and input helpers reject unsafe values', () => {
  assert.equal(conversationRoom('abc'), 'conversation:abc');
  assert.equal(isUuid(payload.userId), true);
  assert.equal(validMessageBody('  hello  '), true);
  assert.equal(validMessageBody(' '.repeat(5)), false);
  assert.equal(validMessageBody('x'.repeat(4001)), false);
  assert.equal(validClientId('offline-client-key-1'), true);
  assert.equal(validClientId(''), false);
});

test('rejects a reply whose message is outside the target conversation', async () => {
  const queries = [];
  const repository = new MessagingRepository({
    async query(sql) {
      queries.push(sql);
      if (sql.includes('INSERT INTO tr_messages')) return { rows: [] };
      if (sql.includes('WHERE sender_id = $1 AND client_id = $2')) return { rows: [] };
      throw new Error('Unexpected query');
    },
  });
  await assert.rejects(
    repository.insertMessage({
      conversationId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      senderId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      body: 'crafted cross-thread reply',
      clientId: 'cross-thread-test',
      replyToId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    }),
    (error) => error.code === 'INVALID_REPLY',
  );
  assert.match(queries[0], /reply\.conversation_id=\$1/);
});

test('matches the current database role on every conversation operation', async () => {
  let memberQuery;
  const repository = new MessagingRepository({
    async query(sql, args) {
      memberQuery = { sql, args };
      return { rows: [] };
    },
  });
  const allowed = await repository.member(
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    {
      userId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      role: 'subscriber',
    },
  );
  assert.equal(allowed, false);
  assert.match(memberQuery.sql, /u\.role = \$3/);
  assert.equal(memberQuery.args[2], 'subscriber');
});

test('presence is emitted only to authorized conversation rooms', () => {
  const sent = [];
  const io = {
    emit() { throw new Error('presence must never use a global emit'); },
    to(room) {
      return { emit(event, payload) { sent.push({ room, event, payload }); } };
    },
  };
  emitPresence(io, ['aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'], {
    userId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    online: true,
  });
  assert.deepEqual(sent.map(item => item.room), [
    'conversation:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  ]);
  assert.equal(sent[0].payload.conversationId, 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
});

test('maps read receipts to the client event contract', async () => {
  let receiptSql = '';
  const repository = new MessagingRepository({
    async query(sql) {
      receiptSql = sql;
      return {
        rows: [{
          message_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          user_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
          read_at: '2026-08-28T12:00:00.000Z',
        }],
      };
    },
  });
  assert.deepEqual(await repository.markRead({
    conversationId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    userId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    messageId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  }), {
    messageId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    userId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    readAt: '2026-08-28T12:00:00.000Z',
  });
  assert.match(receiptSql, /m\.sender_id <> \$2/);
});