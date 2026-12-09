// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({ query: vi.fn(), session: { value: null as null | object } }));
vi.mock('@/lib/trusted-results/session', () => ({ getSession: () => mocks.session.value }));
vi.mock('@/lib/trusted-results/db', () => ({ getPool: () => ({ query: mocks.query }) }));

import { GET } from './route';

describe('incident evidence access', () => {
  beforeEach(() => {
    mocks.query.mockReset();
    mocks.session.value = null;
  });

  it('denies anonymous access to approved incident evidence', async () => {
    mocks.query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{
        mime_type: 'image/png',
        file_size_bytes: 2,
        data: Buffer.from([1, 2]),
        status: 'approved',
        reporter_id: 'owner',
        reporter_status: 'approved',
      }],
    });
    const response = await GET(
      new NextRequest('http://localhost/api/trusted-results/incidents/media/m1'),
      { params: Promise.resolve({ id: 'm1' }) },
    );
    expect(response.status).toBe(403);
    expect(response.headers.get('cache-control')).not.toContain('public');
  });

  it('denies a non-owner eyewitness access to approved evidence', async () => {
    mocks.session.value = { role: 'eyewitness', userId: 'someone-else' };
    mocks.query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{
        mime_type: 'image/jpeg', file_size_bytes: 2, data: Buffer.from([1, 2]),
        reporter_id: 'owner', reporter_status: 'approved',
      }],
    });
    const response = await GET(
      new NextRequest('http://localhost/api/trusted-results/incidents/media/m1'),
      { params: Promise.resolve({ id: 'm1' }) },
    );
    expect(response.status).toBe(403);
  });

  it('serves pending evidence to its owner with private caching', async () => {
    mocks.session.value = { role: 'eyewitness', userId: 'owner' };
    mocks.query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{
        mime_type: 'image/png',
        file_size_bytes: 2,
        data: Buffer.from([1, 2]),
        status: 'pending',
        reporter_id: 'owner',
        reporter_status: 'approved',
      }],
    });
    const response = await GET(
      new NextRequest('http://localhost/api/trusted-results/incidents/media/m1'),
      { params: Promise.resolve({ id: 'm1' }) },
    );
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  });
});