// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  populate: vi.fn(),
}));

vi.mock('@/lib/trusted-results/session', () => ({
  requireRole: () => ({
    ok: true,
    session: {
      userId: '00000000-0000-4000-8000-000000000001',
      role: 'super-admin',
      displayName: 'Super Admin',
      issuedAt: 1,
    },
  }),
}));

vi.mock('@/lib/trusted-results/db', () => ({
  withTx: async (fn: (client: { query: typeof mocks.query }) => unknown) =>
    fn({ query: mocks.query }),
}));

vi.mock('@/lib/trusted-results/electionCoverage', async importOriginal => {
  const actual = await importOriginal<typeof import('@/lib/trusted-results/electionCoverage')>();
  return {
    ...actual,
    populateElectionPollingUnits: mocks.populate,
  };
});

import { DELETE, PATCH } from './route';

function request(body: Record<string, unknown>) {
  return new NextRequest('http://localhost/api/trusted-results/elections/EL-LAGOS', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Lagos Governorship 2027',
      type: 'Governorship',
      election_date: '2027-03-01',
      state: 'Lagos',
      status: 'upcoming',
      ...body,
    }),
  });
}

const context = { params: Promise.resolve({ id: 'EL-LAGOS' }) };

describe('trusted-results election coverage updates', () => {
  beforeEach(() => {
    mocks.query.mockReset();
    mocks.populate.mockReset();
  });

  it('preserves existing coverage when ordinary election details are edited', async () => {
    mocks.query
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ type: 'Governorship', state: 'Lagos' }],
      })
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 'EL-LAGOS' }] });

    const response = await PATCH(request({ name: 'Updated Lagos Governorship' }), context);
    expect(response.status).toBe(200);
    expect(mocks.query).toHaveBeenCalledTimes(2);
    expect(mocks.query.mock.calls[1][1][5]).toBe(false);
    expect(mocks.populate).not.toHaveBeenCalled();
  });

  it('blocks replacing coverage after any result submission exists', async () => {
    mocks.query
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ type: 'Governorship', state: 'Lagos' }],
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ has_submissions: true, has_candidates: false, has_declaration: false }],
      });

    const response = await PATCH(request({
      polling_unit_coverage: { mode: 'state', state: 'Lagos' },
    }), context);
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/cannot be replaced after submissions/i),
    });
    expect(mocks.populate).not.toHaveBeenCalled();
    expect(mocks.query).toHaveBeenCalledTimes(2);
  });

  it('does not transplant a configured ballot into a replacement constituency', async () => {
    mocks.query
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ type: 'State Assembly', state: 'Nasarawa', constituency_id: 'SC/688/NW' }],
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ has_submissions: false, has_candidates: true, has_declaration: false }],
      });
    const response = await PATCH(request({
      name: 'Nassarawa State Constituency Election',
      type: 'State Assembly',
      state: 'Nasarawa',
      polling_unit_coverage: {
        mode: 'constituency',
        constituency_id: 'SC/687/NW',
      },
    }), context);
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/configured ballot and declaration/i),
    });
    expect(mocks.populate).not.toHaveBeenCalled();
  });

  it('rejects replacing coverage with a legacy partial polling-unit array', async () => {
    const response = await PATCH(request({
      pollingUnits: [{
        code: 'PU-ONE',
        name: 'Only One Polling Unit',
        state: 'Lagos',
      }],
    }), context);
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/Manual polling-unit lists/i),
    });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('rejects non-canonical election types before coverage replacement', async () => {
    const response = await PATCH(request({
      type: 'presidential',
      polling_unit_coverage: { mode: 'state', state: 'Lagos' },
    }), context);
    expect(response.status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
    expect(mocks.populate).not.toHaveBeenCalled();
  });

  it('protects append-only declaration history from election deletion', async () => {
    mocks.query
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ id: 'EL-LAGOS' }] })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ has_submissions: false, has_decision_history: true }],
      });
    const response = await DELETE(new NextRequest(
      'http://localhost/api/trusted-results/elections/EL-LAGOS',
      { method: 'DELETE' },
    ), context);
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/decision history cannot be deleted/i),
    });
    expect(mocks.query).toHaveBeenCalledTimes(2);
  });
});