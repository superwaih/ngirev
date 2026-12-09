import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { encodeSession, type SessionPayload } from '@/lib/trusted-results/session';

const query = vi.hoisted(() => vi.fn());
vi.mock('./service', () => ({
  pool: () => ({ query }),
}));

import { requireLiveMessagingSession } from './auth';

const session: SessionPayload = {
  userId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  role: 'super-admin',
  displayName: 'Admin',
  issuedAt: Math.floor(Date.now() / 1000),
};

function requestFor(payload = session) {
  return new NextRequest('http://localhost/api/messages/admin', {
    headers: { cookie: `tr_session=${encodeSession(payload)}` },
  });
}

describe('live messaging identity validation', () => {
  beforeEach(() => {
    process.env.SESSION_SECRET = 'test-session-secret-long-enough';
    query.mockReset();
  });

  it('rejects a suspended user even when their signed cookie is still valid', async () => {
    query.mockResolvedValue({ rows: [] });
    const result = await requireLiveMessagingSession(requestFor(), 'super-admin');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(401);
  });

  it('rejects a demoted user whose live role no longer matches the cookie', async () => {
    query.mockResolvedValue({
      rows: [{ role: 'administrator', display_name: 'Admin', messaging_scope_verified_at: null }],
    });
    const result = await requireLiveMessagingSession(requestFor(), 'super-admin');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(401);
  });

  it('allows only the requested live role', async () => {
    query.mockResolvedValue({
      rows: [{ role: 'super-admin', display_name: 'Current Admin', messaging_scope_verified_at: null }],
    });
    const result = await requireLiveMessagingSession(requestFor(), 'super-admin');
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.session.displayName).toBe('Current Admin');
  });

  it('rejects an approved subscriber whose messaging scope is unverified', async () => {
    query.mockResolvedValue({
      rows: [{ role: 'subscriber', display_name: 'Subscriber', messaging_scope_verified_at: null }],
    });
    const result = await requireLiveMessagingSession(requestFor({
      ...session,
      role: 'subscriber',
      displayName: 'Subscriber',
    }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(403);
  });
});