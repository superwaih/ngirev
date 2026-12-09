// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
}));

vi.mock('@/lib/trusted-results/session', () => ({
  requireSession: () => ({
    ok: true,
    session: {
      userId: '00000000-0000-0000-0000-000000000001',
      role: 'eyewitness',
      displayName: 'Test Eyewitness',
      issuedAt: 1,
    },
  }),
}));

vi.mock('@/lib/trusted-results/db', () => ({
  getPool: () => ({ query: mocks.query }),
}));

import { GET, PATCH } from './route';

describe('trusted-results notification API', () => {
  beforeEach(() => {
    mocks.query.mockReset();
  });

  it('serializes approval and redemption rows into the eyewitness UI contract', async () => {
    mocks.query.mockResolvedValueOnce({
      rows: [
        {
          id: '11111111-1111-1111-1111-111111111111',
          type: 'submission_approved',
          submission_id: '22222222-2222-2222-2222-222222222222',
          redemption_id: null,
          message: 'Your EC8A submission was approved. You earned 150 points!',
          read_at: null,
          created_at: '2026-08-25T00:00:00.000Z',
        },
        {
          id: '33333333-3333-3333-3333-333333333333',
          type: 'redemption_paid',
          submission_id: null,
          redemption_id: '44444444-4444-4444-4444-444444444444',
          message: 'Your cash-out has been marked paid.',
          read_at: '2026-08-25T00:01:00.000Z',
          created_at: '2026-08-25T00:00:30.000Z',
        },
      ],
    });

    const response = await GET(new NextRequest(
      'http://localhost/api/trusted-results/notifications',
    ));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      notifications: [
        expect.objectContaining({
          type: 'verification',
          title: 'Submission approved',
          body: expect.stringMatching(/150 points/),
          unread: true,
          link: '/eyewitness/pu-results',
        }),
        expect.objectContaining({
          type: 'verification',
          title: 'Cash-out paid',
          unread: false,
          link: '/eyewitness/wallet',
        }),
      ],
    });
  });

  it('marks only the signed user’s selected notifications as read', async () => {
    mocks.query.mockResolvedValueOnce({ rowCount: 2, rows: [] });
    const ids = [
      '11111111-1111-1111-1111-111111111111',
      '33333333-3333-3333-3333-333333333333',
    ];
    const response = await PATCH(new NextRequest(
      'http://localhost/api/trusted-results/notifications',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      },
    ));
    expect(response.status).toBe(200);
    expect(mocks.query).toHaveBeenCalledWith(
      expect.stringMatching(/user_id = \$2/),
      [ids, '00000000-0000-0000-0000-000000000001'],
    );
  });
});