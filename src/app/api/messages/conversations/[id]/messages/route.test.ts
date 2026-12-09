// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const REQUESTED_CONVERSATION = '22222222-2222-4222-8222-222222222222';
const FORMER_CONVERSATION = '33333333-3333-4333-8333-333333333333';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  canAccess: vi.fn(),
}));

vi.mock('@/lib/messaging/auth', () => ({
  requireLiveMessagingSession: () => ({
    ok: true,
    session: {
      userId: USER_ID,
      role: 'subscriber',
      displayName: 'Verified Subscriber',
      issuedAt: 1,
    },
  }),
}));

vi.mock('@/lib/messaging/service', () => ({
  canAccess: mocks.canAccess,
  messageJson: (row: Record<string, unknown>) => row,
  pool: () => ({ query: mocks.query }),
}));

vi.mock('@/lib/trusted-results/db', () => ({
  withTx: (fn: (client: { query: typeof mocks.query }) => unknown) =>
    fn({ query: mocks.query }),
}));

import { POST } from './route';

describe('HTTP messaging idempotency', () => {
  beforeEach(() => {
    mocks.query.mockReset();
    mocks.canAccess.mockReset();
    mocks.canAccess.mockResolvedValue(true);
  });

  it('rejects a clientId already used in a former conversation without returning or emitting its message', async () => {
    mocks.query
      .mockResolvedValueOnce({ rowCount: 0, rows: [] })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ id: '44444444-4444-4444-8444-444444444444', conversation_id: FORMER_CONVERSATION }],
      });

    const response = await POST(
      new NextRequest(`http://localhost/api/messages/conversations/${REQUESTED_CONVERSATION}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body: 'New conversation message',
          clientId: 'reused-after-membership-ended',
        }),
      }),
      { params: Promise.resolve({ id: REQUESTED_CONVERSATION }) },
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: 'clientId was already used for another conversation',
    });
    expect(mocks.canAccess).toHaveBeenCalledOnce();
    expect(mocks.query).toHaveBeenCalledTimes(2);
    expect(mocks.query.mock.calls.some(([sql]) => String(sql).includes('pg_notify'))).toBe(false);
    expect(mocks.query.mock.calls.some(([sql]) => String(sql).includes('SELECT *'))).toBe(false);
  });
});