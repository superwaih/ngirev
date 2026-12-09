// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  auth: {
    value: {
      ok: true,
      session: {
        userId: '00000000-0000-0000-0000-000000000001',
        role: 'eyewitness',
        displayName: 'Test Eyewitness',
        issuedAt: 1,
      },
    } as Record<string, unknown>,
  },
}));

vi.mock('@/lib/trusted-results/session', () => ({
  requireRole: () => mocks.auth.value,
  requireSession: vi.fn(),
}));

vi.mock('@/lib/trusted-results/db', () => ({
  getPool: vi.fn(),
  withTx: async (fn: (client: { query: typeof mocks.query }) => unknown) =>
    fn({ query: mocks.query }),
}));

import {
  detectEvidenceMime,
  validateEvidenceImage,
} from '@/lib/trusted-results/evidence';
import { POST } from './route';

const PNG = Uint8Array.from(Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
));

function submissionRequest(
  overrides: Record<string, string | null> = {},
  bytes = PNG,
  mime = 'image/png',
  bvas = false,
) {
  const values = {
    electionId: 'EL-2026-GOV-LA',
    pollingUnitId: '11111111-1111-1111-1111-111111111111',
    capturedAt: new Date(Date.now() - 1_000).toISOString(),
    latitude: '6.5244',
    longitude: '3.3792',
    accuracy: '5',
    accreditedVoters: '90',
    votesCast: '80',
    validVotes: '75',
    rejectedVotes: '5',
    partyVotes: JSON.stringify({ APC: 40, PDP: 35 }),
    ...overrides,
  };
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value != null) form.set(key, value);
  }
  form.set('ec8aPhoto', new File([bytes], 'ec8a.png', { type: mime }));
  if (bvas) {
    form.set('bvasPhoto', new File([PNG], 'bvas.png', { type: 'image/png' }));
    form.set('bvasCapturedAt', new Date(Date.now() - 1_000).toISOString());
    form.set('bvasLatitude', '6.5245');
    form.set('bvasLongitude', '3.3793');
    form.set('bvasAccuracy', '6');
  }
  return new NextRequest('http://localhost/api/trusted-results/submissions', {
    method: 'POST',
    body: form,
  });
}

describe('trusted-results submission integrity', () => {
  beforeEach(() => {
    mocks.query.mockReset();
    mocks.auth.value = {
      ok: true,
      session: {
        userId: '00000000-0000-0000-0000-000000000001',
        role: 'eyewitness',
        displayName: 'Test Eyewitness',
        issuedAt: 1,
      },
    };
  });

  it('rejects anonymous submission before parsing evidence or querying the database', async () => {
    mocks.auth.value = {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorised' }, { status: 401 }),
    };
    const response = await POST(submissionRequest());
    expect(response.status).toBe(401);
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('detects signatures but requires a real decodable image', async () => {
    expect(detectEvidenceMime(PNG)).toBe('image/png');
    expect(detectEvidenceMime(new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0xff, 0xd9])))
      .toBe('image/jpeg');
    expect(detectEvidenceMime(new Uint8Array([1, 2, 3, 4]))).toBeNull();
    await expect(validateEvidenceImage(PNG, 'image/png')).resolves.toBe('image/png');
    await expect(validateEvidenceImage(
      new Uint8Array([0xff, 0xd8, 0xff, 0x00, 0xff, 0xd9]),
      'image/jpeg',
    )).resolves.toBeNull();
    await expect(validateEvidenceImage(
      new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      'image/png',
    )).resolves.toBeNull();
  });

  it('rejects a mislabeled or corrupt evidence file before any database query', async () => {
    const response = await POST(submissionRequest({}, new Uint8Array([1, 2, 3, 4])));
    expect(response.status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('rejects a report without mandatory EC8A evidence before database work', async () => {
    const request = submissionRequest();
    const form = await request.formData();
    form.delete('ec8aPhoto');
    const response = await POST(new NextRequest(request.url, { method: 'POST', body: form }));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: expect.stringMatching(/ec8aPhoto/) });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('rejects missing required EC8A counts before database work', async () => {
    const response = await POST(submissionRequest({ rejectedVotes: null }));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/EC8A counts/i),
    });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('rejects legacy standalone BVAS submissions before database work', async () => {
    const response = await POST(submissionRequest({ formType: 'BVAS' }));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({ error: expect.stringMatching(/standalone BVAS/i) });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('rejects a polling unit that is not assigned to the signed reporter', async () => {
    mocks.query.mockResolvedValueOnce({ rowCount: 0, rows: [] });
    const response = await POST(submissionRequest());
    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/not assigned/i),
    });
  });

  it('rejects EC8A counts above the official registered-voter roll', async () => {
    mocks.query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{ status: 'active', registered_voters: 80 }],
    });
    const response = await POST(submissionRequest());
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/80 registered voters/i),
    });
    expect(mocks.query).toHaveBeenCalledTimes(1);
  });

  it('rejects submissions after an election enters collation', async () => {
    mocks.query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{ status: 'collation', registered_voters: 850 }],
    });
    const response = await POST(submissionRequest());
    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/only accepted for active elections/i),
    });
    expect(mocks.query).toHaveBeenCalledTimes(1);
  });

  it('requires every configured constituency candidate, including explicit zero totals', async () => {
    mocks.query
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ status: 'active', constituency_id: 'SC/04/AB', registered_voters: 850 }],
      })
      .mockResolvedValueOnce({
        rowCount: 2,
        rows: [{ party_code: 'APC' }, { party_code: 'PDP' }],
      });
    const response = await POST(submissionRequest({
      partyVotes: JSON.stringify({ APC: 75 }),
    }));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/every configured constituency candidate/i),
      configuredParties: ['APC', 'PDP'],
    });
    expect(mocks.query).toHaveBeenCalledTimes(2);
  });

  it('persists evidence only after assignment, election and voter limits pass', async () => {
    mocks.query
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ status: 'active', registered_voters: 850 }],
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ id: '22222222-2222-2222-2222-222222222222', created_at: new Date() }],
      })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] });
    const response = await POST(submissionRequest());
    expect(response.status).toBe(201);
    expect(mocks.query).toHaveBeenCalledTimes(3);
    expect(mocks.query.mock.calls[1][1][3]).toBe('EC8A');
    expect(mocks.query.mock.calls[2][0]).toContain("'EC8A'");
  });

  it('atomically inserts optional BVAS media in the same report transaction', async () => {
    mocks.query
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ status: 'active', registered_voters: 850 }],
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{ id: '22222222-2222-2222-2222-222222222222', created_at: new Date() }],
      })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] });
    const response = await POST(submissionRequest({}, PNG, 'image/png', true));
    expect(response.status).toBe(201);
    expect(mocks.query).toHaveBeenCalledTimes(4);
    expect(mocks.query.mock.calls[2][0]).toContain("'EC8A'");
    expect(mocks.query.mock.calls[3][0]).toContain("'BVAS'");
  });

  it('validates optional BVAS evidence before any report or media insert', async () => {
    const request = submissionRequest({}, PNG, 'image/png', true);
    const form = await request.formData();
    form.set(
      'bvasPhoto',
      new File([new Uint8Array([1, 2, 3, 4])], 'bvas.png', { type: 'image/png' }),
    );
    const response = await POST(new NextRequest(request.url, { method: 'POST', body: form }));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/bvasPhoto.*valid JPEG or PNG/i),
    });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('scopes duplicate open reports to the signed reporter rather than the whole polling unit', async () => {
    const { readFile } = await import('node:fs/promises');
    const schema = await readFile(
      new URL('../../../../lib/trusted-results/schema.sql', import.meta.url),
      'utf8',
    );

    expect(schema).toMatch(
      /ON tr_submissions \(election_id, polling_unit_id, reporter_id, form_type\)/,
    );
    expect(schema).not.toMatch(
      /ON tr_submissions \(election_id, polling_unit_id, form_type\)\s+WHERE status IN \('pending', 'approved'\)/,
    );
  });
});