// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  connect: vi.fn(),
}));

vi.mock('@/lib/trusted-results/session', () => {
  const deny = () => ({
    ok: false,
    response: NextResponse.json({ error: 'Unauthorised' }, { status: 401 }),
  });
  return { requireSession: deny, requireRole: deny };
});

vi.mock('@/lib/trusted-results/db', () => ({
  getPool: () => ({ query: mocks.query, connect: mocks.connect }),
  withTx: vi.fn(),
}));

import { GET as getElections } from './elections/route';
import { GET as getReporters } from './reporters/route';
import { GET as getWallet } from './wallet/route';
import { GET as getRedemptions, POST as postRedemption } from './redemptions/route';
import { GET as getSubmissions, POST as postSubmission } from './submissions/route';

function req(path: string, init?: ConstructorParameters<typeof NextRequest>[1]) {
  return new NextRequest(`http://localhost/api/trusted-results/${path}`, init);
}

describe('anonymous trusted-results access', () => {
  beforeEach(() => {
    mocks.query.mockReset();
    mocks.connect.mockReset();
  });

  it.each([
    ['list reporter assignments', () => getElections(req('elections'))],
    ['list approved reporter accounts', () => getReporters(req('reporters'))],
    ['list submissions', () => getSubmissions(req('submissions?mine=1'))],
    ['access a wallet', () => getWallet(req('wallet'))],
    ['list redemptions', () => getRedemptions(req('redemptions'))],
    ['redeem points', () => postRedemption(req('redemptions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ points: 100 }),
    }))],
    ['submit evidence', () => postSubmission(req('submissions', { method: 'POST' }))],
  ])('cannot %s', async (_label, call) => {
    const response = await call();
    expect(response.status).toBe(401);
    expect(mocks.query).not.toHaveBeenCalled();
    expect(mocks.connect).not.toHaveBeenCalled();
  });
});