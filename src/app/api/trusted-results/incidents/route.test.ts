// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  session: {
    value: {
      ok: true,
      session: {
        userId: '00000000-0000-0000-0000-000000000001',
        role: 'eyewitness',
        displayName: 'Reporter',
        issuedAt: 1,
      },
    } as Record<string, unknown>,
  },
}));

vi.mock('@/lib/trusted-results/session', () => ({
  requireRole: () => mocks.session.value,
  requireSession: () => mocks.session.value,
}));
vi.mock('@/lib/trusted-results/db', () => ({
  getPool: () => ({ query: mocks.query }),
  withTx: (fn: (client: { query: typeof mocks.query }) => unknown) =>
    fn({ query: mocks.query }),
}));

import { GET, POST } from './route';

const PNG = Uint8Array.from(Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
));

function request(
  capturedAt = new Date(Date.now() - 1_000).toISOString(),
  locationCapturedAt = capturedAt,
) {
  const form = new FormData();
  form.set('electionId', 'EL-2026-GOV-LA');
  form.set('pollingUnitId', '11111111-1111-1111-1111-111111111111');
  form.set('category', 'violence');
  form.set('severity', 'high');
  form.set('title', 'Disruption near polling unit');
  form.set('description', 'Security intervened after a disruption near the polling unit.');
  form.set('capturedAt', capturedAt);
  form.set('locationCapturedAt', locationCapturedAt);
  form.set('latitude', '6.52');
  form.set('longitude', '3.37');
  form.set('accuracy', '5');
  form.set('photo', new File([PNG], 'incident.png', { type: 'image/png' }));
  return new NextRequest('http://localhost/api/trusted-results/incidents', {
    method: 'POST',
    body: form,
  });
}

describe('incident collection route', () => {
  beforeEach(() => {
    mocks.query.mockReset();
    mocks.session.value = {
      ok: true,
      session: {
        userId: '00000000-0000-0000-0000-000000000001',
        role: 'eyewitness',
        displayName: 'Reporter',
        issuedAt: 1,
      },
    };
  });

  it('rejects an anonymous create before database access', async () => {
    mocks.session.value = {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorised' }, { status: 401 }),
    };
    expect((await POST(request())).status).toBe(401);
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('does not trust an unassigned client election and polling unit scope', async () => {
    mocks.query.mockResolvedValueOnce({ rowCount: 0, rows: [] });
    expect((await POST(request())).status).toBe(403);
    expect(mocks.query).toHaveBeenCalledTimes(1);
  });

  it('creates an incident with server-stamped JPEG evidence atomically', async () => {
    mocks.query
      .mockResolvedValueOnce({ rowCount: 1, rows: [{ status: 'active' }] })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ id: 'incident-1', status: 'pending', created_at: new Date() }],
      })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] });
    const response = await POST(request());
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({ id: 'incident-1', status: 'pending' });
    expect(mocks.query.mock.calls[2][0]).toContain('tr_incident_media');
    const mediaParams = mocks.query.mock.calls[2][1];
    const stored = mediaParams[3] as Buffer;
    expect(mediaParams[1]).toBe('image/jpeg');
    expect(mocks.query.mock.calls[1][1][8]).toBe(mediaParams[5]);
    expect(stored.equals(Buffer.from(PNG))).toBe(false);
    await expect(sharp(stored).metadata()).resolves.toMatchObject({ format: 'jpeg' });
  });

  it('rejects captures older than ten minutes before database access', async () => {
    const response = await POST(request(new Date(Date.now() - 10 * 60_000 - 1).toISOString()));
    expect(response.status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('rejects missing, invalid, or distant location fixes before database access', async () => {
    const timestamp = new Date(Date.now() - 1_000).toISOString();
    for (const locationTimestamp of ['', 'not-a-timestamp',
      new Date(Date.now() - 30_000).toISOString()]) {
      const response = await POST(request(timestamp, locationTimestamp));
      expect(response.status).toBe(400);
    }
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('scopes eyewitness listing to the signed reporter and normalizes evidence URLs', async () => {
    mocks.query.mockResolvedValueOnce({
      rows: [{
        id: 'incident-1',
        reporter_id: '00000000-0000-0000-0000-000000000001',
        reporter_name: 'Reporter',
        election_id: 'EL-1',
        election_name: 'Election',
        polling_unit_id: 'pu-1',
        location_captured_at: '2026-01-01T00:00:02.000Z',
        evidence: [{
          id: 'media-1', locationCapturedAt: '2026-01-01T00:00:02.000Z',
          latitude: '6.5', longitude: '3.3', accuracy: '5',
        }],
      }],
    });
    const response = await GET(new NextRequest('http://localhost/api/trusted-results/incidents'));
    const body = await response.json();
    expect(mocks.query.mock.calls[0][0]).toContain('WHERE i.reporter_id = $1');
    expect(mocks.query.mock.calls[0][1]).toEqual([
      '00000000-0000-0000-0000-000000000001',
    ]);
    expect(body.incidents[0].evidence[0].url)
      .toBe('/api/trusted-results/incidents/media/media-1');
    expect(body.incidents[0].locationCapturedAt).toBe('2026-01-01T00:00:02.000Z');
    expect(body.incidents[0].evidence[0].locationCapturedAt).toBe('2026-01-01T00:00:02.000Z');
  });

  it('allows administrators to list all incidents without a reporter parameter', async () => {
    mocks.session.value = {
      ok: true,
      session: {
        userId: '00000000-0000-0000-0000-000000000002',
        role: 'administrator',
        displayName: 'Admin',
        issuedAt: 1,
      },
    };
    mocks.query.mockResolvedValueOnce({ rows: [] });
    expect((await GET(new NextRequest('http://localhost/api/trusted-results/incidents'))).status)
      .toBe(200);
    expect(mocks.query.mock.calls[0][0]).not.toContain('WHERE i.reporter_id = $1');
    expect(mocks.query.mock.calls[0][1]).toEqual([]);
  });

  it('returns ordered review history with actor names only to administrators', async () => {
    mocks.session.value = {
      ok: true,
      session: {
        userId: 'admin-1', role: 'administrator', displayName: 'Admin', issuedAt: 1,
      },
    };
    mocks.query.mockResolvedValueOnce({
      rows: [{
        id: 'incident-1', reporter_id: 'reporter-1', reporter_name: 'Reporter',
        election_id: 'EL-1', polling_unit_id: 'pu-1', evidence: [],
        review_history: [{
          id: 'event-1', actorId: 'admin-1', actorName: 'Admin',
          fromStatus: 'pending', toStatus: 'approved', reason: null,
          createdAt: '2026-01-01T00:00:00.000Z',
        }],
      }],
    });
    const body = await (await GET(new NextRequest('http://localhost/api/trusted-results/incidents'))).json();
    expect(mocks.query.mock.calls[0][0]).toContain('ORDER BY re.created_at ASC');
    expect(body.incidents[0].reviewHistory).toEqual([expect.objectContaining({
      actorId: 'admin-1', actorName: 'Admin', toStatus: 'approved',
    })]);
  });
});