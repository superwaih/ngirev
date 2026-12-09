// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const query = vi.fn();

vi.mock('@/lib/trusted-results/session', () => ({
  requireRole: () => ({
    ok: true,
    session: { userId: 'admin-1', role: 'super-admin' },
  }),
  requireSession: () => ({
    ok: true,
    session: { userId: 'admin-1', role: 'super-admin' },
  }),
}));
vi.mock('@/lib/trusted-results/db', () => ({
  getPool: () => ({ query }),
  withTx: (fn: (client: { query: typeof query }) => unknown) => fn({ query }),
}));

import { DELETE, POST } from './route';

const params = { params: Promise.resolve({ id: 'election-1' }) };

describe('constituency candidate ballot locking', () => {
  beforeEach(() => query.mockReset());

  it('locks the election row before adding a candidate', async () => {
    query
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ constituency_id: 'SC/04/AB', has_submissions: false }],
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{
          id: 'candidate-1',
          name: 'Ada Candidate',
          party_code: 'APC',
          ballot_number: 1,
          constituency_id: 'SC/04/AB',
        }],
      });
    const response = await POST(new NextRequest('http://localhost/candidates', {
      method: 'POST',
      body: JSON.stringify({ name: 'Ada Candidate', partyCode: 'APC', ballotNumber: 1 }),
      headers: { 'Content-Type': 'application/json' },
    }), params);
    expect(response.status).toBe(201);
    expect(String(query.mock.calls[0][0])).toMatch(/FOR UPDATE OF e/);
    expect(query.mock.calls[1][1][1]).toBe('SC/04/AB');
  });

  it('cannot add or remove candidates after submissions begin', async () => {
    query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{ constituency_id: 'SC/04/AB', has_submissions: true }],
    });
    const add = await POST(new NextRequest('http://localhost/candidates', {
      method: 'POST',
      body: JSON.stringify({ name: 'Ada Candidate', partyCode: 'APC' }),
      headers: { 'Content-Type': 'application/json' },
    }), params);
    expect(add.status).toBe(409);
    expect(query).toHaveBeenCalledTimes(1);

    query.mockReset();
    query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{ has_submissions: true }],
    });
    const remove = await DELETE(new NextRequest(
      'http://localhost/candidates?candidateId=candidate-1',
      { method: 'DELETE' },
    ), params);
    expect(remove.status).toBe(409);
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('permanently locks candidate changes after an authoritative decision', async () => {
    query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{
        constituency_id: 'SC/04/AB',
        has_submissions: false,
        has_decision_history: true,
      }],
    });
    const add = await POST(new NextRequest('http://localhost/candidates', {
      method: 'POST',
      body: JSON.stringify({ name: 'Ada Candidate', partyCode: 'APC' }),
      headers: { 'Content-Type': 'application/json' },
    }), params);
    expect(add.status).toBe(409);
    await expect(add.json()).resolves.toMatchObject({
      error: expect.stringMatching(/permanently locked/i),
    });

    query.mockReset();
    query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{ has_submissions: false, has_decision_history: true }],
    });
    const remove = await DELETE(new NextRequest(
      'http://localhost/candidates?candidateId=candidate-1',
      { method: 'DELETE' },
    ), params);
    expect(remove.status).toBe(409);
    await expect(remove.json()).resolves.toMatchObject({
      error: expect.stringMatching(/permanently locked/i),
    });
  });
});