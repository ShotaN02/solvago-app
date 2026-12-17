/**
 * @file solvagoController.js
 * @description Complete REST API controller for Solvago (Supabase PostgreSQL).
 * Enforces: Vendor sends quote -> Consumer accepts/rejects quote ->
 *             Vendor starts only after approval -> Consumer cancel / Vendor reject.
 */

import pool from '../db/pool.js'; // Adjust path if your pg Pool export is elsewhere

/**
 * Helper: Hydrate a job row with its chronological messages.
 */
async function hydrateJob(jobRow) {
  const msgRes = await pool.query(
    `SELECT message_id AS id, job_id, sender, message_text AS text, sent_at
     FROM job_messages
     WHERE job_id = $1
     ORDER BY sent_at ASC, message_id ASC`,
    [jobRow.job_id]
  );

  return {
    id: jobRow.job_id,
    job_id: jobRow.job_id,
    consumerId: jobRow.consumer_id,
    vendorId: jobRow.vendor_id,
    vendorName: jobRow.vendor_name || null,
    service: jobRow.service_name,
    address: jobRow.address,
    description: jobRow.description,
    scheduledSlot: jobRow.scheduled_slot,
    status: jobRow.status,
    quoteAmount: jobRow.quote_amount !== null ? Number(jobRow.quote_amount) : 0,
    quoteApproved: Boolean(jobRow.quote_approved),
    rating: jobRow.rating,
    feedback: jobRow.feedback,
    createdAt: jobRow.created_at,
    updatedAt: jobRow.updated_at,
    messages: msgRes.rows,
  };
}

/**
 * GET /api/health
 */
export async function getHealth(req, res, next) {
  try {
    const result = await pool.query('SELECT NOW() AS now');
    return res.status(200).json({
      success: true,
      service: 'Solvago Cloud API',
      database: 'Connected (PostgreSQL)',
      timestamp: result.rows[0].now,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/services
 */
export async function getServices(req, res, next) {
  try {
    const result = await pool.query(
      'SELECT service_id, name, icon_name, pro_count_label FROM services ORDER BY name ASC'
    );
    return res.status(200).json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/vendors?category=
 */
export async function getVendors(req, res, next) {
  try {
    const { category } = req.query;
    let query = `
      SELECT v.*, s.name AS category_name
      FROM vendors v
      LEFT JOIN services s ON v.service_id = s.service_id
    `;
    const params = [];

    if (category) {
      query += ` WHERE LOWER(v.service_id) = LOWER($1) OR LOWER(s.name) = LOWER($1)`;
      params.push(category);
    }

    query += ` ORDER BY v.rating DESC, v.reviews_count DESC`;
    const result = await pool.query(query, params);
    return res.status(200).json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/jobs
 * Consumer submits a new booking request (starts at 'Pending').
 */
export async function createJob(req, res, next) {
  try {
    const {
      consumerId = null,
      vendorId,
      serviceName,
      address,
      description,
      scheduledSlot,
    } = req.body;

    if (!vendorId || !serviceName || !address || !description || !scheduledSlot) {
      return res.status(400).json({
        success: false,
        error: { message: 'All booking fields are required.' },
      });
    }

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const jobId = `SOLV-${randomNum}`;

    const insertRes = await pool.query(
      `INSERT INTO service_requests
       (job_id, consumer_id, vendor_id, service_name, address, description, scheduled_slot, status, quote_amount, quote_approved)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'Pending', 0, FALSE)
       RETURNING *`,
      [jobId, consumerId, vendorId, serviceName, address, description, scheduledSlot]
    );

    const jobRow = insertRes.rows[0];
    const vendorRes = await pool.query('SELECT name FROM vendors WHERE vendor_id = $1', [vendorId]);
    jobRow.vendor_name = vendorRes.rows[0]?.name || null;

    return res.status(201).json({
      success: true,
      data: await hydrateJob(jobRow),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/jobs
 */
export async function getJobs(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT sr.*, v.name AS vendor_name
       FROM service_requests sr
       LEFT JOIN vendors v ON sr.vendor_id = v.vendor_id
       ORDER BY sr.created_at DESC`
    );

    const jobs = await Promise.all(result.rows.map(hydrateJob));
    return res.status(200).json({ success: true, data: jobs });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/jobs/:jobId
 */
export async function getJobById(req, res, next) {
  try {
    const { jobId } = req.params;
    const result = await pool.query(
      `SELECT sr.*, v.name AS vendor_name
       FROM service_requests sr
       LEFT JOIN vendors v ON sr.vendor_id = v.vendor_id
       WHERE sr.job_id = $1`,
      [jobId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { code: 'JOB_NOT_FOUND', message: `Job ${jobId} not found.` },
      });
    }

    return res.status(200).json({
      success: true,
      data: await hydrateJob(result.rows[0]),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/jobs/:jobId
 * Enforces exact quotation & job lifecycle transitions.
 */
export async function updateJob(req, res, next) {
  try {
    const { jobId } = req.params;
    const { action, quoteAmount, rating, feedback } = req.body;

    const existing = await pool.query(
      'SELECT * FROM service_requests WHERE job_id = $1',
      [jobId]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { code: 'JOB_NOT_FOUND', message: `Job ${jobId} not found.` },
      });
    }

    const job = existing.rows[0];
    let nextStatus = job.status;
    let nextQuote = job.quote_amount;
    let nextApproved = job.quote_approved;

    switch (action) {
      case 'send_quote': {
        if (job.status !== 'Pending') {
          return res.status(400).json({
            success: false,
            error: { message: 'Quotation can only be sent when job is Pending.' },
          });
        }
        const parsedQuote = Number(quoteAmount);
        if (!Number.isFinite(parsedQuote) || parsedQuote <= 0) {
          return res.status(400).json({
            success: false,
            error: { message: 'Quotation amount must be greater than 0.' },
          });
        }
        nextQuote = parsedQuote;
        nextApproved = false;
        nextStatus = 'Quote Pending';
        break;
      }

      case 'accept_quote': {
        if (job.status !== 'Quote Pending') {
          return res.status(400).json({
            success: false,
            error: { message: 'No pending quotation available to accept.' },
          });
        }
        nextApproved = true;
        nextStatus = 'Approved'; // Unlocks Vendor's Start Service button
        break;
      }

      case 'reject_quote': {
        if (job.status !== 'Quote Pending') {
          return res.status(400).json({
            success: false,
            error: { message: 'No pending quotation available to reject.' },
          });
        }
        nextApproved = false;
        nextStatus = 'Pending'; // Loops back so Vendor can send a new quote
        break;
      }

      case 'start_service': {
        if (!job.quote_approved || job.status !== 'Approved') {
          return res.status(400).json({
            success: false,
            error: {
              message: 'Consumer must accept the quotation before work can start.',
            },
          });
        }
        nextStatus = 'In Progress';
        break;
      }

      case 'complete_job': {
        if (job.status !== 'In Progress') {
          return res.status(400).json({
            success: false,
            error: { message: 'Only an In Progress job can be completed.' },
          });
        }
        nextStatus = 'Completed';
        break;
      }

      case 'reject_request': {
        if (['In Progress', 'Completed'].includes(job.status)) {
          return res.status(400).json({
            success: false,
            error: { message: 'Cannot reject a job that is in progress or completed.' },
          });
        }
        nextStatus = 'Rejected';
        break;
      }

      case 'submit_review': {
        if (job.status !== 'Completed') {
          return res.status(400).json({
            success: false,
            error: { message: 'Only completed jobs can be reviewed.' },
          });
        }
        const parsedRating = Number(rating);
        if (!Number.isInteger(parsedRating) || parsedRating < 1 || parsedRating > 5) {
          return res.status(400).json({
            success: false,
            error: { message: 'Rating must be an integer between 1 and 5.' },
          });
        }
        break;
      }

      default:
        return res.status(400).json({
          success: false,
          error: { message: `Invalid action: ${action}` },
        });
    }

    const updatedRes = await pool.query(
      `UPDATE service_requests
       SET status = $1,
           quote_amount = $2,
           quote_approved = $3,
           rating = COALESCE($4, rating),
           feedback = COALESCE($5, feedback),
           updated_at = NOW()
       WHERE job_id = $6
       RETURNING *`,
      [
        nextStatus,
        nextQuote,
        nextApproved,
        rating !== undefined ? Number(rating) : null,
        feedback !== undefined ? String(feedback).trim() : null,
        jobId,
      ]
    );

    const updatedRow = updatedRes.rows[0];
    const vendorRes = await pool.query(
      'SELECT name FROM vendors WHERE vendor_id = $1',
      [updatedRow.vendor_id]
    );
    updatedRow.vendor_name = vendorRes.rows[0]?.name || null;

    return res.status(200).json({
      success: true,
      data: await hydrateJob(updatedRow),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/jobs/:jobId
 * Consumer cancels request (cascades deletion to job_messages).
 */
export async function deleteJob(req, res, next) {
  try {
    const { jobId } = req.params;
    const deleted = await pool.query(
      'DELETE FROM service_requests WHERE job_id = $1 RETURNING job_id',
      [jobId]
    );

    if (deleted.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: { code: 'JOB_NOT_FOUND', message: `Job ${jobId} not found.` },
      });
    }

    return res.status(200).json({
      success: true,
      data: { deleted: deleted.rows[0].job_id },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/jobs/:jobId/messages
 */
export async function addJobMessage(req, res, next) {
  try {
    const { jobId } = req.params;
    const { sender, text } = req.body;

    if (!sender || !text || !String(text).trim()) {
      return res.status(400).json({
        success: false,
        error: { message: 'Sender and non-empty message text are required.' },
      });
    }

    const msgRes = await pool.query(
      `INSERT INTO job_messages (job_id, sender, message_text)
       VALUES ($1, $2, $3)
       RETURNING message_id AS id, job_id, sender, message_text AS text, sent_at`,
      [jobId, sender, String(text).trim()]
    );

    return res.status(201).json({ success: true, data: msgRes.rows[0] });
  } catch (err) {
    next(err);
  }
}