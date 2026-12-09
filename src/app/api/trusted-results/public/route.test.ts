// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const query = vi.fn();

vi.mock('@/lib/trusted-results/db', () => ({ getPool: () => ({ query }) }));

import { GET } from './route';

describe('trusted-results public boundary', () => {
  beforeEach(() => {
    query.mockReset();
  });

  it('queries only approved EC8A evidence', async () => {
    query
      .mockResolvedValueOnce({ rows: [{ id: 'e1', name: 'Election', type: 'Governor', election_date: '2026-01-01', state: 'Lagos' }] })
      .mockResolvedValueOnce({ rows: [] });
    const response = await GET(new NextRequest('http://localhost/api/trusted-results/public'));
    expect(response.status).toBe(200);
    expect(query).toHaveBeenCalledTimes(2);
    for (const [sql] of query.mock.calls) {
      expect(String(sql)).toContain("s.form_type='EC8A'");
    }
  });

  it('returns candidate rankings and never declares from arithmetic alone', async () => {
    query
      .mockResolvedValueOnce({
        rows: [{
          id: 'leg-1',
          name: 'Arochukwu State Constituency 2027',
          type: 'State Assembly',
          election_date: '2027-02-27',
          state: 'Abia',
          polling_units: 2,
          constituency_id: 'SC/04/AB',
          constituency_code: 'SC/04/AB',
          constituency_name: 'AROCHUKWU',
          constituency_level: 'state_assembly',
        }],
      })
      .mockResolvedValueOnce({
        rows: [
          { form_type: 'EC8A', polling_unit_id: 'pu-1', party_votes: { APC: 100, PDP: 80 }, accredited_voters: 220, votes_cast: 190, valid_votes: 180, rejected_votes: 10 },
          { form_type: 'EC8A', polling_unit_id: 'pu-2', party_votes: { APC: 90, PDP: 110 }, accredited_voters: 230, votes_cast: 210, valid_votes: 200, rejected_votes: 10 },
        ],
      })
      .mockResolvedValueOnce({
        rows: [
          { id: 'candidate-apc', name: 'Ada Candidate', party_code: 'APC', ballot_number: 1 },
          { id: 'candidate-pdp', name: 'Peter Candidate', party_code: 'PDP', ballot_number: 2 },
        ],
      });
    const response = await GET(new NextRequest('http://localhost/api/trusted-results/public'));
    const body = await response.json();
    expect(body.elections[0]).toMatchObject({
      constituency: { id: 'SC/04/AB' },
      resultStatus: 'tied',
      reporting: { approvedPollingUnits: 2, expectedPollingUnits: 2, percentage: 100 },
      leaders: ['APC', 'PDP'],
    });
    expect(body.elections[0].candidates.map((item: { name: string }) => item.name))
      .toEqual(['Ada Candidate', 'Peter Candidate']);
  });
});