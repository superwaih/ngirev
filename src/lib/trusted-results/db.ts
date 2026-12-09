/**
 * db.ts – thin PostgreSQL connection pool + transaction helper.
 *
 * Uses the `pg` package (assumed installed by parent).
 * Connection string is read from DATABASE_URL env var.
 *
 * Exports:
 *   pool      – raw Pool for one-shot queries
 *   withTx    – single exported transaction helper
 */

import { Pool, PoolClient } from 'pg';

// Lazy-init so that importing this file in a test environment without a real
// DB doesn't throw immediately.
let _pool: Pool | null = null;

export function getPool(): Pool {
  if (!_pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is required for trusted-results domain');
    }
    _pool = new Pool({ connectionString, max: 10 });
  }
  return _pool;
}

/** Convenience alias */
export const pool = new Proxy({} as Pool, {
  get(_target, prop) {
    return (getPool() as unknown as Record<string | symbol, unknown>)[prop];
  },
});

/**
 * withTx – wraps a callback in a BEGIN/COMMIT/ROLLBACK transaction.
 *
 * @example
 *   const result = await withTx(async (client) => {
 *     await client.query('INSERT INTO …');
 *     return await client.query('SELECT …');
 *   });
 */
export async function withTx<T>(
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
