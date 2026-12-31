const fs = require('fs');
const { Pool } = require('pg');

function isLocalDatabaseUrl(databaseUrl) {
  try {
    const parsed = new URL(databaseUrl);
    const host = parsed.hostname.toLowerCase();
    return host === 'localhost' || host === '127.0.0.1' || host === '::1';
  } catch {
    return false;
  }
}

function buildSslConfig(databaseUrl) {
  // Explicitly allow disabling SSL only for local development databases
  if (isLocalDatabaseUrl(databaseUrl) && process.env.PG_SSL !== 'true') {
    return false;
  }

  // Secure TLS verification enabled by default for Supabase / cloud PostgreSQL
  const ssl = { rejectUnauthorized: true };

  if (process.env.PG_SSL_CA) {
    // Support inline PEM certificate with escaped newlines in hosting env vars
    ssl.ca = process.env.PG_SSL_CA.replace(/\\n/g, '\n');
  } else if (process.env.PG_SSL_CA_PATH && fs.existsSync(process.env.PG_SSL_CA_PATH)) {
    ssl.ca = fs.readFileSync(process.env.PG_SSL_CA_PATH, 'utf8');
  }

  return ssl;
}

function sanitizeConnectionString(databaseUrl) {
  try {
    const parsed = new URL(databaseUrl);
    // Avoid pg v8 sslmode query parameter overriding explicit ssl configuration object
    if (!isLocalDatabaseUrl(databaseUrl) && parsed.searchParams.has('sslmode')) {
      parsed.searchParams.delete('sslmode');
    }
    return parsed.toString();
  } catch {
    return databaseUrl;
  }
}

let pool = null;

function getPool() {
  if (pool) return pool;

  const rawUrl = process.env.DATABASE_URL ? process.env.DATABASE_URL.trim() : '';
  if (!rawUrl) {
    throw new Error(
      'DATABASE_URL environment variable is not configured. Set DATABASE_URL to your Supabase PostgreSQL connection string.'
    );
  }

  const ssl = buildSslConfig(rawUrl);
  pool = new Pool({
    connectionString: sanitizeConnectionString(rawUrl),
    ssl,
    max: Number(process.env.PG_POOL_MAX) || 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  pool.on('error', (err) => {
    console.error('[PostgreSQL Pool Error]:', err.message);
  });

  return pool;
}

const query = (text, params = []) => getPool().query(text, params);

const withTransaction = async (fn) => {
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
};

const connectPG = async () => {
  try {
    const res = await query('SELECT current_database() AS db, NOW() AS now');
    const { db } = res.rows[0];
    console.log(`[PostgreSQL Connected]: database="${db}"`);
    return getPool();
  } catch (error) {
    console.error(`[PostgreSQL Connection Error]: ${error.message}`);
    process.exit(1);
  }
};

const closePG = async () => {
  if (pool) {
    await pool.end();
    pool = null;
  }
};

module.exports = {
  getPool,
  query,
  withTransaction,
  connectPG,
  closePG,
};
