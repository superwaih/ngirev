// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  query: vi.fn(),
  populate: vi.fn(),
  role: {
    value: 'super-admin',
  },
}));

vi.mock('@/lib/trusted-results/session', () => ({
  requireRole: () => ({
    ok: true,
    session: {
      userId: '00000000-0000-4000-8000-000000000001',
      role: mocks.role.value,
      displayName: 'Super Admin',
      issuedAt: 1,
    },
  }),
  requireSession: () => ({
    ok: true,
    session: {
      userId: '00000000-0000-4000-8000-000000000001',
      role: mocks.role.value,
      displayName: 'Super Admin',
      issuedAt: 1,
    },
  }),
}));

vi.mock('@/lib/trusted-results/db', () => ({
  getPool: () => ({ query: mocks.query }),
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

import { GET, POST } from './route';

describe('trusted-results election coverage API', () => {
  beforeEach(() => {
    mocks.query.mockReset();
    mocks.populate.mockReset();
    mocks.role.value = 'super-admin';
  });

  it('does not load or return every polling unit in the administrator list', async () => {
    mocks.query.mockResolvedValueOnce({
      rowCount: 1,
      rows: [{
        id: 'EL-NATIONAL',
        name: 'Presidential Election',
        type: 'Presidential',
        election_date: '2027-02-27',
        state: 'National',
        status: 'active',
        polling_units: 176846,
      }],
    });

    const response = await GET(new NextRequest(
      'http://localhost/api/trusted-results/elections?admin=1',
    ));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      elections: [{
        id: 'EL-NATIONAL',
        pollingUnitCount: 176846,
        pollingUnits: [],
      }],
    });
    expect(mocks.query).toHaveBeenCalledTimes(1);
  });

  it('shows eyewitnesses every active election while returning only their assigned polling units', async () => {
    mocks.role.value = 'eyewitness';
    mocks.query
      .mockResolvedValueOnce({
        rowCount: 2,
        rows: [
          {
            id: 'EL-ASSIGNED',
            name: 'Assigned Governorship Election',
            type: 'Governorship',
            election_date: '2026-03-01',
            state: 'Lagos',
            status: 'active',
            polling_units: 13325,
          },
          {
            id: 'EL-UNASSIGNED',
            name: 'Unassigned Presidential Election',
            type: 'Presidential',
            election_date: '2026-03-01',
            state: 'National',
            status: 'active',
            polling_units: 176846,
          },
        ],
      })
      .mockResolvedValueOnce({
        rowCount: 1,
        rows: [{
          id: 'PU-1',
          election_id: 'EL-ASSIGNED',
          pu_code: '24-01-01-001',
          name: 'Assigned Polling Unit',
          ward: 'Ward 1',
          lga: 'Ikeja',
          state: 'Lagos',
          registered_voters: 850,
        }],
      });

    const response = await GET(new NextRequest(
      'http://localhost/api/trusted-results/elections?status=active',
    ));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      elections: [
        {
          id: 'EL-ASSIGNED',
          isAssigned: true,
          pollingUnits: [{ id: 'PU-1' }],
        },
        {
          id: 'EL-UNASSIGNED',
          isAssigned: false,
          pollingUnits: [],
        },
      ],
    });
    expect(mocks.query).toHaveBeenCalledTimes(2);
  });

  it('creates national coverage from a compact selection', async () => {
    mocks.query.mockResolvedValueOnce({ rowCount: 1, rows: [] });
    mocks.populate.mockResolvedValueOnce(176846);

    const response = await POST(new NextRequest(
      'http://localhost/api/trusted-results/elections',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: 'EL-2027-PRES',
          name: 'Presidential Election 2027',
          type: 'Presidential',
          election_date: '2027-02-27',
          state: 'National',
          status: 'upcoming',
          polling_unit_coverage: { mode: 'national' },
        }),
      },
    ));

    expect(response.status).toBe(201);
    expect(mocks.query.mock.calls[0][1][6]).toBe(176846);
    expect(mocks.populate).toHaveBeenCalledWith(
      expect.objectContaining({ query: mocks.query }),
      'EL-2027-PRES',
      { mode: 'national' },
    );
  });

  it('creates a legislative contest from one resolved official constituency', async () => {
    mocks.query
      .mockResolvedValueOnce({ rowCount: 1, rows: [] })
      .mockResolvedValueOnce({ rowCount: 1, rows: [] });
    mocks.populate.mockResolvedValueOnce(212);

    const response = await POST(new NextRequest(
      'http://localhost/api/trusted-results/elections',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: 'EL-2027-SC-687-NW',
          name: 'Nassarawa State Constituency Election 2027',
          type: 'State Assembly',
          election_date: '2027-02-27',
          state: 'Nasarawa',
          status: 'upcoming',
          polling_unit_coverage: {
            mode: 'constituency',
            constituency_id: 'SC/687/NW',
          },
        }),
      },
    ));

    expect(response.status).toBe(201);
    expect(mocks.query.mock.calls[0][1]).toEqual(expect.arrayContaining([
      'SC/687/NW',
      'SC/687/NW',
      'NASSARAWA',
      'state_assembly',
    ]));
    expect(mocks.populate).toHaveBeenCalledWith(
      expect.objectContaining({ query: mocks.query }),
      'EL-2027-SC-687-NW',
      { mode: 'constituency', constituencyId: 'SC/687/NW' },
    );
    expect(String(mocks.query.mock.calls[1][0])).toContain('constituency_id');
  });

  it('creates a split legislative contest resolved by the reviewed EdonKast ward partition', async () => {
    const response = await POST(new NextRequest(
      'http://localhost/api/trusted-results/elections',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Lagos Island Federal Constituency Election 2027',
          type: 'House of Reps',
          election_date: '2027-02-27',
          state: 'Lagos',
          status: 'upcoming',
          polling_unit_coverage: {
            mode: 'constituency',
            constituency_id: 'FC/238/LA',
          },
        }),
      },
    ));
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      id: expect.any(String),
    });
    expect(mocks.query).toHaveBeenCalled();
    expect(mocks.populate).toHaveBeenCalledWith(
      expect.objectContaining({ query: mocks.query }),
      expect.any(String),
      { mode: 'constituency', constituencyId: 'FC/238/LA' },
    );
  });

  it('rejects creating an election without polling-unit coverage', async () => {
    const response = await POST(new NextRequest(
      'http://localhost/api/trusted-results/elections',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Empty Governorship Election',
          type: 'Governorship',
          election_date: '2027-03-01',
          state: 'Lagos',
          status: 'upcoming',
        }),
      },
    ));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/State or National/i),
    });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('rejects legacy manual polling-unit arrays that bypass complete coverage', async () => {
    const response = await POST(new NextRequest(
      'http://localhost/api/trusted-results/elections',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Partial Presidential Election',
          type: 'Presidential',
          election_date: '2027-02-27',
          state: 'National',
          status: 'upcoming',
          polling_units_scope: [{
            code: 'PU-ONE',
            name: 'Only One Polling Unit',
            state: 'Lagos',
          }],
        }),
      },
    ));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/Manual polling-unit lists/i),
    });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('rejects non-canonical election types that could bypass National coverage', async () => {
    const response = await POST(new NextRequest(
      'http://localhost/api/trusted-results/elections',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Presidential Election Variant',
          type: 'presidential',
          election_date: '2027-02-27',
          state: 'Lagos',
          status: 'upcoming',
          polling_unit_coverage: { mode: 'state', state: 'Lagos' },
        }),
      },
    ));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: expect.stringMatching(/supported type/i),
    });
    expect(mocks.query).not.toHaveBeenCalled();
  });
});