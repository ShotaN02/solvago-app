/**
 * @file crudDemo.js
 * @description Standalone verification script demonstrating Create, Read, Update,
 * and Delete (CRUD) SQL operations on the Cloud PostgreSQL database.
 */
const pool = require('./pool');

async function runCrudDemo() {
  const demoJobId = 'SOLV-9999';
  console.log('=== SOLVAGO CLOUD DATABASE CRUD DEMONSTRATION ===\n');

  try {
    // 1. CREATE (INSERT)
    console.log('1. [CREATE] Inserting new service request SOLV-9999...');
    const createRes = await pool.query(
      `INSERT INTO service_requests
       (job_id, vendor_id, service_name, address, description, scheduled_slot, status, quote_amount)
       VALUES ($1, $2, $3, $4, $5, $6, 'Pending', 0.00)
       RETURNING job_id, service_name, status, quote_amount, created_at`,
      [demoJobId, 'v2', 'Plumbing', '88 Gaya Street, Kota Kinabalu', 'Clogged bathroom drain', 'Tomorrow, 02:00 PM']
    );
    console.table(createRes.rows);

    // 2. READ (SELECT)
    console.log('2. [READ] Querying SOLV-9999 joined with vendor details...');
    const readRes = await pool.query(
      `SELECT sr.job_id, sr.service_name, v.name AS vendor_name, sr.status, sr.quote_amount
       FROM service_requests sr
       JOIN vendors v ON sr.vendor_id = v.vendor_id
       WHERE sr.job_id = $1`,
      [demoJobId]
    );
    console.table(readRes.rows);

    // 3. UPDATE (UPDATE)
    console.log('3. [UPDATE] Vendor sends quote ($65.00) and Consumer approves -> In Progress...');
    const updateRes = await pool.query(
      `UPDATE service_requests
       SET quote_amount = 65.00, quote_approved = TRUE, status = 'In Progress', updated_at = NOW()
       WHERE job_id = $1
       RETURNING job_id, status, quote_amount, quote_approved, updated_at`,
      [demoJobId]
    );
    console.table(updateRes.rows);

    // 4. DELETE (DELETE)
    console.log('4. [DELETE] Deleting test service request SOLV-9999...');
    const deleteRes = await pool.query(
      `DELETE FROM service_requests WHERE job_id = $1 RETURNING job_id, status`,
      [demoJobId]
    );
    console.table(deleteRes.rows);

    console.log('=== ALL 4 CRUD OPERATIONS COMPLETED SUCCESSFULLY ===');
  } catch (err) {
    console.error('[CRUD Demo Error]:', err.message);
  } finally {
    await pool.end();
  }
}

runCrudDemo();
