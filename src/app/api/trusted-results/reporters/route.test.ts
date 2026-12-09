// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
}));

vi.mock('@/lib/trusted-results/session', () => ({
  requireRole: () => ({
    ok: true,
    session: {
      userId: '00000000-0000-4000-8000-000000000002',
      role: 'administrator',
      displayName: 'Administrator',
      issuedAt: 1,
    },
  }),
}));

vi.mock('@/lib/trusted-results/db', () => ({
  getPool: () => ({ query: mocks.query }),
  withTx: async (fn: (client: { query: typeof mocks.query }) => unknown) =>
    fn({ query: mocks.query }),
}));

import { POST } from './route';

describe('trusted-results reporter provisioning', () => {
  beforeEach(() => {
    mocks.query.mockReset();
  });

  it('stores a salted password hash and never returns credential material', async () => {
    mocks.query.mockResolvedValueOnce({
      rows: [{
        id: '11111111-1111-4111-8111-111111111111',
        email: 'amina@example.test',
        display_name: 'Amina Reporter',
        status: 'approved',
        created_at: new Date().toISOString(),
      }],
    });
    const response = await POST(new NextRequest(
      'http://localhost/api/trusted-results/reporters',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'AMINA@example.test',
          displayName: 'Amina Reporter',
          password: 'a-unique-long-password',
        }),
      },
    ));

    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body).toMatchObject({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'amina@example.test',
      displayName: 'Amina Reporter',
      status: 'approved',
    });
    expect(JSON.stringify(body)).not.toMatch(/password|scrypt|hash/i);
    const params = mocks.query.mock.calls[0][1] as string[];
    expect(params[0]).toBe('amina@example.test');
    expect(params[2]).toMatch(/^scrypt\$/);
    expect(params[2]).not.toContain('a-unique-long-password');
  });
});