// @vitest-environment node

import { afterEach, describe, expect, it, vi } from 'vitest';

const query = vi.fn();
vi.mock('@/lib/trusted-results/db', () => ({ getPool: () => ({ query }) }));

import { GET } from './route';

describe('trusted-results database readiness', () => {
  afterEach(() => {
    delete process.env.DATABASE_URL;
    query.mockReset();
  });

  it('fails closed when DATABASE_URL is not configured', async () => {
    process.env.DATABASE_URL = '';
    const response = await GET();
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({
      ok: false,
      databaseConfigured: false,
      schemaReady: false,
    });
    expect(query).not.toHaveBeenCalled();
  });

  it('reports ready only when all required tables exist', async () => {
    process.env.DATABASE_URL = 'postgresql://example.invalid/test';
    query.mockResolvedValueOnce({ rows: [{ table_count: 10 }] });
    const response = await GET();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      ok: true,
      databaseConfigured: true,
      schemaReady: true,
    });
  });
});