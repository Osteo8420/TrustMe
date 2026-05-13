import pg from 'pg';

const { Pool } = pg;

/**
 * Shared PostgreSQL connection pool.
 * Configure via environment variables:
 *   DATABASE_URL=postgres://user:password@localhost:5432/trustme
 */
export const db = new Pool({
  connectionString: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/trustme',
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 2_000,
});
