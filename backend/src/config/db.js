import { Pool } from 'pg';
import { env } from './env.js';

function resolveDatabaseConnectionString(rawUrl) {
  const parsed = new URL(rawUrl);
  const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();

  // Normalize alias modes ('prefer', 'require', 'verify-ca') to 'verify-full'
  // so pg-connection-string enforces full TLS certificate verification without warnings.
  if (!sslMode || ['prefer', 'require', 'verify-ca'].includes(sslMode)) {
    parsed.searchParams.set('sslmode', 'verify-full');
  }

  return parsed.toString();
}

export const pool = new Pool({
  connectionString: resolveDatabaseConnectionString(env.databaseUrl),
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('[DB] Unexpected PostgreSQL pool error:', err.message);
});

export async function query(text, params) {
  return pool.query(text, params);
}

export async function testDatabaseConnection() {
  const result = await query('SELECT NOW() AS current_time;');
  return result.rows[0];
}

let isPoolClosed = false;

export async function closePool() {
  if (isPoolClosed) return;
  isPoolClosed = true;
  await pool.end();
  console.log('[DB] PostgreSQL pool closed.');
}
