import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';

// Global singleton to prevent pool exhaustion in Next.js development hot-reloading
const globalForDb = globalThis as unknown as {
  dbPool: Pool | undefined;
};

// Clean database connection string
const connectionString =
  process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/spendwise?schema=public';

export const pool =
  globalForDb.dbPool ??
  new Pool({
    connectionString,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.dbPool = pool;
}

/**
 * Execute a parameterized SQL query with automatic client retrieval and release.
 */
export async function query<R extends QueryResultRow = any>(
  text: string,
  params?: any[]
): Promise<QueryResult<R>> {
  const start = Date.now();
  try {
    const res = await pool.query<R>(text, params);
    if (process.env.NODE_ENV === 'development' && Date.now() - start > 500) {
      console.warn(`[Slow Query ${Date.now() - start}ms]: ${text}`);
    }
    return res;
  } catch (error) {
    console.error(`[Database Query Error]:`, error, `SQL: ${text}`);
    throw error;
  }
}

/**
 * Acquire a dedicated client from the pool. Remember to call client.release() when done.
 */
export async function getClient(): Promise<PoolClient> {
  return await pool.connect();
}

/**
 * Execute operations within an atomic PostgreSQL transaction (BEGIN ... COMMIT / ROLLBACK).
 */
export async function withTransaction<T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export interface UserRecord {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
}

/**
 * Ensures a default user exists for single-tenant / local development mode.
 * Returns the default user record.
 */
export async function getDefaultUser(): Promise<UserRecord> {
  const defaultEmail = 'user@spendwise.local';

  try {
    const existing = await query<UserRecord>(
      'SELECT id, email, full_name AS "fullName", avatar_url AS "avatarUrl" FROM users WHERE email = $1 LIMIT 1',
      [defaultEmail]
    );

    if (existing.rows.length > 0) {
      return existing.rows[0];
    }

    // Insert default user and default preferences
    return await withTransaction(async (client) => {
      const insertedUser = await client.query<UserRecord>(
        `INSERT INTO users (email, full_name)
         VALUES ($1, $2)
         RETURNING id, email, full_name AS "fullName", avatar_url AS "avatarUrl"`,
        [defaultEmail, 'Pengguna SpendWise']
      );

      const user = insertedUser.rows[0];

      await client.query(
        `INSERT INTO user_preferences (user_id, currency, theme, date_format)
         VALUES ($1, 'IDR', 'light', 'dd/MM/yyyy')
         ON CONFLICT (user_id) DO NOTHING`,
        [user.id]
      );

      return user;
    });
  } catch (error) {
    console.error('Error ensuring default user:', error);
    throw error;
  }
}

