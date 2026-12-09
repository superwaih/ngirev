// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const query = vi.fn();

vi.mock('@/lib/trusted-results/session', () => ({
  requireRole: () => ({
    ok: true,
    session: { userId: 'admin-1', role: 'super-admin' },
  }),
}));
vi.mock('@/lib/trusted-results/db', () => ({
  getPool: () => ({ query }),
  withTx: (fn: (client: { query: typeof query }) => unknown) => fn({ query }),
}));

import { POST } from './route';

describe('authoritative constituency declaration', () => {
  beforeEach(() => query.mockReset());

  it('locks the election, validates the winner, updates decision time and appends history', async () => {
    query
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ constituency_id: 'SC/04/AB' }] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{}] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] });
    const response = await POST(new NextRequest('http://localhost/declaration', {
      method: 'POST',
      body: JSON.stringify({
        outcome: 'declared',
        winnerCandidateId: 'candidate-1',
        source: 'INEC returning officer declaration',
      }),
      headers: { 'Content-Type': 'application/json' },
    }), { params: Promise.resolve({ id: 'election-1' }) });
    expect(response.status).toBe(200);
    expect(String(query.mock.calls[0][0])).toContain('FOR UPDATE');
    expect(String(query.mock.calls[2][0])).toContain('declared_at=NOW()');
    expect(String(query.mock.calls[3][0])).toContain('tr_result_declaration_events');
  });
});