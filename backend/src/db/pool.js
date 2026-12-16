/**
 * @file pool.js
 * @description Cloud PostgreSQL connection pool (Amazon RDS / Supabase / Neon).
 * Automatically enables SSL for managed cloud endpoints while supporting local dev.
 */
const { Pool } = require('pg');
require('dotenv').config();

const connectionString = process.env.DATABASE_URL;
const useSSL =
  process.env.DB_SSL === 'true' ||
  (connectionString && !connectionString.includes('localhost') && !connectionString.includes('127.0.0.1'));

const pool = new Pool({
  connectionString,
  ssl: useSSL ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('[Cloud DB] Unexpected idle client error:', err.message);
});

module.exports = pool;
