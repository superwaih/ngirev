// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock('@/lib/trusted-results/session', () => ({ getSession: () => null }));
vi.mock('@/lib/trusted-results/db', () => ({ getPool: () => ({ query: mocks.query }) }));

import { GET } from './route';

describe('trusted-results public media boundary', () => {
  beforeEach(() => mocks.query.mockReset());

  it('denies anonymous access to approved BVAS evidence', async () => {
    mocks.query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{
        id: 'm1',
        submission_id: 's1',
        mime_type: 'image/png',
        file_size_bytes: 4,
        data: Buffer.from([1, 2, 3, 4]),
        submission_status: 'approved',
        form_type: 'BVAS',
        reporter_id: '11111111-1111-1111-1111-111111111111',
        reporter_status: 'approved',
      }],
    });
    const response = await GET(
      new NextRequest('http://localhost/api/trusted-results/media/m1'),
      { params: Promise.resolve({ id: 'm1' }) },
    );
    expect(response.status).toBe(403);
  });
});