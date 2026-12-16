/**
 * @file initDb.js
 * @description Executes sql/schema.sql against the configured Cloud PostgreSQL database
 * to create tables and seed initial Solvago records.
 */
const fs = require('fs');
const path = require('path');
const pool = require('./pool');

async function initializeDatabase() {
  try {
    const schemaPath = path.join(__dirname, '../../sql/schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    console.log('[Cloud DB] Connecting and applying schema.sql...');
    await pool.query(sql);
    console.log('[Cloud DB] Schema and seed data applied successfully.');
  } catch (err) {
    console.error('[Cloud DB] Initialization failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

initializeDatabase();
