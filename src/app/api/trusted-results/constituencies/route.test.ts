// @vitest-environment node

import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from './route';

describe('official constituency catalogue API', () => {
  it('returns the official level counts and filters by state', async () => {
    const response = await GET(new NextRequest(
      'http://localhost/api/trusted-results/constituencies?level=senatorial&state=Abia',
    ));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.counts).toEqual({
      senatorial: 109,
      federal: 360,
      state_assembly: 990,
    });
    expect(body.constituencies).toHaveLength(3);
    expect(body.constituencies.every((item: { state: string }) => item.state === 'Abia')).toBe(true);
    expect(body.source.publisher).toMatch(/Independent National Electoral Commission/);
  });

  it('rejects unknown constituency levels', async () => {
    const response = await GET(new NextRequest(
      'http://localhost/api/trusted-results/constituencies?level=governorship',
    ));
    expect(response.status).toBe(400);
  });
});