// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  auth: {
    value: {
      ok: true,
      session: { userId: 'admin-1', role: 'administrator', displayName: 'Admin Person' },
    } as Record<string, unknown>,
  },
}));
vi.mock('@/lib/trusted-results/session', () => ({
  requireRole: () => mocks.auth.value,
}));
vi.mock('@/lib/trusted-results/db', () => ({
  withTx: (fn: (client: { query: typeof mocks.query }) => unknown) =>
    fn({ query: mocks.query }),
}));

import { PATCH } from './route';

function patch(body: object) {
  return new NextRequest('http://localhost/api/trusted-results/incidents/i1/review', {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

describe('incident review route', () => {
  beforeEach(() => {
    mocks.query.mockReset();
    mocks.auth.value = {
      ok: true,
        session: { userId: 'admin-1', role: 'administrator', displayName: 'Admin Person' },
    };
  });

  it('requires administrator authentication', async () => {
    mocks.auth.value = {
      ok: false,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    };
    const response = await PATCH(patch({ status: 'approved' }), {
      params: Promise.resolve({ id: 'i1' }),
    });
    expect(response.status).toBe(403);
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('requires a reason when rejecting', async () => {
    const response = await PATCH(patch({ status: 'rejected' }), {
      params: Promise.resolve({ id: 'i1' }),
    });
    expect(response.status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('locks, updates and audits an approval', async () => {
    mocks.query
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ status: 'pending' }] })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ status: 'approved', reviewed_at: new Date(), updated_at: new Date() }],
      })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] });
    const response = await PATCH(patch({ status: 'approved' }), {
      params: Promise.resolve({ id: 'i1' }),
    });
    expect(response.status).toBe(200);
    expect(mocks.query.mock.calls[0][0]).toContain('FOR UPDATE');
    expect(mocks.query.mock.calls[2][0]).toContain('tr_incident_review_events');
    expect(mocks.query.mock.calls[2][0]).toContain('actor_name');
    expect(mocks.query.mock.calls[2][1]).toContain('Admin Person');
    await expect(response.json()).resolves.toMatchObject({ id: 'i1', status: 'approved' });
  });
});