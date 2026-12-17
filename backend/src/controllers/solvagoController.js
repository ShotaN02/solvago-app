/**
 * @file solvagoController.js
 * @description Business logic & parameterized SQL queries for Solvago REST API endpoints.
 * Supports mandatory post-signup onboarding, profile editing for both roles,
 * live database vendor queries, and request cancellation / rejection.
 */
const pool = require('../db/pool');
const { ApiError } = require('../middleware/errorHandler');

const ALLOWED_STATUSES = [
  'Pending',
  'Quote Pending',
  'Approved',
  'In Progress',
  'Completed',
  'Cancelled',
  'Rejected',
];

const CATEGORY_TO_SERVICE_ID = {
  Plumbing: 'plumbing',
  Electrical: 'electrical',
  'Home Cleaning': 'cleaning',
  Painting: 'painting',
};

function mapUserRow(u, vendorRow = null) {
  return {
    id: u.user_id,
    fullName: u.full_name,
    email: u.email,
    role: u.role,
    phone: u.phone || '',
    address: u.address || '',
    businessName: u.business_name || '',
    serviceCategory: u.service_category || 'Plumbing',
    hourlyRate: u.hourly_rate || vendorRow?.baseRate || '$45/hr',
    bio: u.bio || vendorRow?.bio || '',
    profileCompleted: Boolean(u.profile_completed),
    vendorId: vendorRow?.id || null,
  };
}

async function formatJobWithMessages(jobRow) {
  const msgResult = await pool.query(
    `SELECT message_id AS id, sender, message_text AS text, sent_at AS "sentAt"
     FROM job_messages
     WHERE job_id = $1
     ORDER BY message_id ASC`,
    [jobRow.job_id]
  );

  return {
    id: jobRow.job_id,
    consumerId: jobRow.consumer_id,
    consumerName: jobRow.consumer_name || 'Jane Doe',
    service: jobRow.service_name,
    vendorId: jobRow.vendor_id,
    vendorName: jobRow.vendor_name || 'Apex Home Solutions',
    address: jobRow.address,
    description: jobRow.description,
    date: jobRow.scheduled_slot,
    status: jobRow.status,
    quoteAmount: Number(jobRow.quote_amount),
    quoteApproved: jobRow.quote_approved,
    reviewSubmitted: jobRow.review_submitted,
    rating: jobRow.rating || 5,
    feedback: jobRow.feedback || '',
    messages: msgResult.rows,
    createdAt: jobRow.created_at,
    updatedAt: jobRow.updated_at,
  };
}

// POST /api/auth/login & POST /api/auth/signup
exports.authenticate = async (req, res, next) => {
  try {
    const { authMode = 'login', role = 'consumer', fullName, email, password } = req.body;

    if (!email || !password) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Email address and password are required.');
    }
    if (!['consumer', 'vendor'].includes(role)) {
      throw new ApiError(400, 'INVALID_ROLE', 'Role must be either consumer or vendor.');
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (authMode === 'signup') {
      if (password.length < 6) {
        throw new ApiError(400, 'VALIDATION_ERROR', 'Password must be at least 6 characters.');
      }

      const duplicateCheck = await pool.query(`SELECT user_id FROM users WHERE email = $1`, [normalizedEmail]);
      if (duplicateCheck.rows.length > 0) {
        throw new ApiError(409, 'EMAIL_EXISTS', 'An account with this email already exists. Please log in.');
      }

      const initialName = (fullName && fullName.trim()) || normalizedEmail.split('@')[0];

      // Create user with profile_completed = FALSE so onboarding runs immediately
      const insertRes = await pool.query(
        `INSERT INTO users (full_name, email, password_hash, role, profile_completed)
         VALUES ($1, $2, $3, $4, FALSE)
         RETURNING *`,
        [initialName, normalizedEmail, `hashed_${password}`, role]
      );

      const u = insertRes.rows[0];
      return res.status(201).json({
        success: true,
        token: `solvago-jwt-${u.user_id}`,
        user: mapUserRow(u, null),
      });
    }

    // STRICT LOGIN VALIDATION
    const existing = await pool.query(`SELECT * FROM users WHERE email = $1`, [normalizedEmail]);
    if (existing.rows.length === 0) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Account not found. Please check your email or sign up first.');
    }

    const u = existing.rows[0];
    if (u.password_hash !== `hashed_${password}`) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Incorrect password. Please try again.');
    }
    if (u.role !== role) {
      throw new ApiError(
        403,
        'ROLE_MISMATCH',
        `This email is registered as a ${u.role}. Please switch Account Type to ${
          u.role === 'consumer' ? 'Consumer' : 'Vendor'
        }.`
      );
    }

    let vendorRow = null;
    if (u.role === 'vendor') {
      const vLookup = await pool.query(
        `SELECT vendor_id AS id, name, service_id AS "serviceId", base_rate AS "baseRate", bio
         FROM vendors WHERE user_id = $1 LIMIT 1`,
        [u.user_id]
      );
      vendorRow = vLookup.rows[0] || null;
    }

    return res.status(200).json({
      success: true,
      token: `solvago-jwt-${u.user_id}`,
      user: mapUserRow(u, vendorRow),
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/users/profile (Initial Onboarding & Later Profile Edits for BOTH Consumer & Vendor)
exports.updateUserProfile = async (req, res, next) => {
  try {
    const {
      userId,
      email,
      role,
      fullName,
      phone,
      address,
      businessName,
      serviceCategory,
      hourlyRate,
      bio,
    } = req.body;

    if (!userId && !email) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'User identifier is required.');
    }
    if (!fullName || !fullName.trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Full name is required.');
    }
    if (!address || !address.trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Address / service area is required.');
    }

    const userLookup = await pool.query(
      `SELECT * FROM users WHERE user_id = $1 OR email = $2 LIMIT 1`,
      [userId || null, (email || '').trim().toLowerCase()]
    );
    if (userLookup.rows.length === 0) {
      throw new ApiError(404, 'USER_NOT_FOUND', 'User profile not found.');
    }

    const existingUser = userLookup.rows[0];
    const effectiveRole = role || existingUser.role;

    if (effectiveRole === 'vendor' && (!businessName || !businessName.trim())) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Business name is required for vendors.');
    }

    const cleanCategory = effectiveRole === 'vendor' ? serviceCategory || 'Plumbing' : null;
    const formattedRate =
      effectiveRole === 'vendor'
        ? String(hourlyRate || '45').includes('$')
          ? String(hourlyRate)
          : `$${hourlyRate || '45'}/hr`
        : null;
    const cleanBio =
      bio && bio.trim()
        ? bio.trim()
        : effectiveRole === 'vendor'
        ? `Licensed ${cleanCategory} specialist serving ${address.trim()}.`
        : '';

    const updatedUserRes = await pool.query(
      `UPDATE users
       SET full_name = $1,
           phone = $2,
           address = $3,
           business_name = $4,
           service_category = $5,
           hourly_rate = $6,
           bio = $7,
           profile_completed = TRUE
       WHERE user_id = $8
       RETURNING *`,
      [
        fullName.trim(),
        (phone || '').trim(),
        address.trim(),
        effectiveRole === 'vendor' ? businessName.trim() : null,
        cleanCategory,
        formattedRate,
        cleanBio,
        existingUser.user_id,
      ]
    );

    const updatedUser = updatedUserRes.rows[0];
    let vendorRow = null;

    // Sync Vendor listing in the public `vendors` catalog table so Consumers see it live
    if (effectiveRole === 'vendor') {
      const serviceId = CATEGORY_TO_SERVICE_ID[cleanCategory] || 'plumbing';
      const displayBio = `${cleanBio} (Area: ${address.trim()})`;

      const existingVendor = await pool.query(
        `SELECT vendor_id FROM vendors WHERE user_id = $1 LIMIT 1`,
        [updatedUser.user_id]
      );

      if (existingVendor.rows.length > 0) {
        const vUpd = await pool.query(
          `UPDATE vendors
           SET name = $1, service_id = $2, base_rate = $3, bio = $4
           WHERE user_id = $5
           RETURNING vendor_id AS id, name, service_id AS "serviceId", base_rate AS "baseRate", bio`,
          [businessName.trim(), serviceId, formattedRate, displayBio, updatedUser.user_id]
        );
        vendorRow = vUpd.rows[0];
      } else {
        const newVendorId = `v-${Date.now().toString().slice(-6)}`;
        const vIns = await pool.query(
          `INSERT INTO vendors (vendor_id, user_id, name, service_id, rating, reviews_count, base_rate, response_time, badge, bio)
           VALUES ($1, $2, $3, $4, 5.0, 1, $5, '< 20 mins', 'Verified Pro', $6)
           RETURNING vendor_id AS id, name, service_id AS "serviceId", base_rate AS "baseRate", bio`,
          [newVendorId, updatedUser.user_id, businessName.trim(), serviceId, formattedRate, displayBio]
        );
        vendorRow = vIns.rows[0];
      }
    }

    res.status(200).json({
      success: true,
      user: mapUserRow(updatedUser, vendorRow),
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/services (READ with dynamic live vendor counts from DB)
exports.getServices = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT s.service_id AS id,
              s.name,
              s.icon_name AS "iconName",
              COUNT(v.vendor_id)::int AS "vendorCount"
       FROM services s
       LEFT JOIN vendors v ON s.service_id = v.service_id
       GROUP BY s.service_id, s.name, s.icon_name
       ORDER BY s.name ASC`
    );
    const formatted = result.rows.map((r) => ({
      id: r.id,
      name: r.name,
      iconName: r.iconName,
      count: `${r.vendorCount} ${r.vendorCount === 1 ? 'pro' : 'pros'}`,
    }));
    res.status(200).json({ success: true, data: formatted });
  } catch (err) {
    next(err);
  }
};

// GET /api/vendors?category=:categoryId (READ live vendors from Cloud DB only)
exports.getVendors = async (req, res, next) => {
  try {
    const { category } = req.query;
    let queryText = `
      SELECT vendor_id AS id, user_id AS "userId", name, service_id AS service,
             rating::float, reviews_count AS reviews, base_rate AS "baseRate",
             response_time AS "responseTime", badge, bio
      FROM vendors
    `;
    const params = [];
    if (category) {
      queryText += ` WHERE service_id = $1`;
      params.push(category.toLowerCase());
    }
    queryText += ` ORDER BY rating DESC, name ASC`;

    const result = await pool.query(queryText, params);
    res.status(200).json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
};

// GET /api/jobs (READ ALL)
exports.getAllJobs = async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT sr.*, v.name AS vendor_name, u.full_name AS consumer_name
       FROM service_requests sr
       LEFT JOIN vendors v ON sr.vendor_id = v.vendor_id
       LEFT JOIN users u ON sr.consumer_id = u.user_id
       ORDER BY sr.created_at DESC`
    );
    const formatted = await Promise.all(result.rows.map(formatJobWithMessages));
    res.status(200).json({ success: true, data: formatted });
  } catch (err) {
    next(err);
  }
};

// GET /api/jobs/:jobId (READ ONE)
exports.getJobById = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const result = await pool.query(
      `SELECT sr.*, v.name AS vendor_name, u.full_name AS consumer_name
       FROM service_requests sr
       LEFT JOIN vendors v ON sr.vendor_id = v.vendor_id
       LEFT JOIN users u ON sr.consumer_id = u.user_id
       WHERE sr.job_id = $1`,
      [jobId]
    );
    if (result.rows.length === 0) {
      throw new ApiError(404, 'JOB_NOT_FOUND', `Service request '${jobId}' was not found.`);
    }
    const job = await formatJobWithMessages(result.rows[0]);
    res.status(200).json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
};

// POST /api/jobs (CREATE new service request in Cloud DB)
exports.createJob = async (req, res, next) => {
  try {
    const {
      jobId,
      consumerId = null,
      vendorId = 'v1',
      service = 'Plumbing',
      address,
      description,
      date = 'Tomorrow, 10:00 AM',
      quoteAmount = 0,
    } = req.body;

    if (!address || !description) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Service address and issue description are required.');
    }

    const generatedId = jobId || `SOLV-${Math.floor(1000 + Math.random() * 9000)}`;

    await pool.query(
      `INSERT INTO service_requests
       (job_id, consumer_id, vendor_id, service_name, address, description, scheduled_slot, status, quote_amount, quote_approved)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'Pending', $8, FALSE)`,
      [generatedId, consumerId, vendorId, service, address.trim(), description.trim(), date, Number(quoteAmount) || 0]
    );

    await pool.query(
      `INSERT INTO job_messages (job_id, sender, message_text) VALUES
       ($1, 'consumer', $2)`,
      [generatedId, `New booking request: ${description.trim()}`]
    );

    const fullRow = await pool.query(
      `SELECT sr.*, v.name AS vendor_name, u.full_name AS consumer_name
       FROM service_requests sr
       LEFT JOIN vendors v ON sr.vendor_id = v.vendor_id
       LEFT JOIN users u ON sr.consumer_id = u.user_id
       WHERE sr.job_id = $1`,
      [generatedId]
    );

    const job = await formatJobWithMessages(fullRow.rows[0]);
    res.status(201).json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/jobs/:jobId (UPDATE - Quotation, Approval, Status, Cancel, Reject, Rating & Review)
exports.updateJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const {
      action,
      vendorId,
      address,
      description,
      date,
      status,
      quoteAmount,
      quoteApproved,
      reviewSubmitted,
      rating,
      feedback,
    } = req.body;

    if (quoteAmount !== undefined && Number(quoteAmount) < 0) {
      throw new ApiError(400, 'INVALID_QUOTE', 'Quotation amount cannot be negative.');
    }
    if (rating !== undefined && (Number(rating) < 1 || Number(rating) > 5)) {
      throw new ApiError(400, 'INVALID_RATING', 'Rating must be between 1 and 5 stars.');
    }

    const existing = await pool.query(`SELECT * FROM service_requests WHERE job_id = $1`, [jobId]);
    if (existing.rows.length === 0) {
      throw new ApiError(404, 'JOB_NOT_FOUND', `Service request '${jobId}' was not found.`);
    }

    const current = existing.rows[0];
    let nextStatus = status ?? current.status;
    let nextQuoteAmount = quoteAmount !== undefined ? Number(quoteAmount) : current.quote_amount;
    let nextQuoteApproved =
      quoteApproved !== undefined ? Boolean(quoteApproved) : current.quote_approved;
    let nextReviewSubmitted =
      reviewSubmitted !== undefined ? Boolean(reviewSubmitted) : current.review_submitted;

    // Handle action-based quotation & lifecycle transitions
    if (action) {
      switch (action) {
        case 'send_quote': {
          const parsedQuote = Number(quoteAmount);
          if (!Number.isFinite(parsedQuote) || parsedQuote <= 0) {
            throw new ApiError(400, 'INVALID_QUOTE', 'Quotation amount must be greater than 0.');
          }
          nextQuoteAmount = parsedQuote;
          nextQuoteApproved = false;
          nextStatus = 'Quote Pending';
          break;
        }
        case 'accept_quote': {
          if (current.status !== 'Quote Pending') {
            throw new ApiError(400, 'INVALID_STATE', 'No pending quotation available to accept.');
          }
          nextQuoteApproved = true;
          nextStatus = 'Approved';
          break;
        }
        case 'reject_quote': {
          if (current.status !== 'Quote Pending') {
            throw new ApiError(400, 'INVALID_STATE', 'No pending quotation available to reject.');
          }
          nextQuoteApproved = false;
          nextStatus = 'Pending'; // Loops back so vendor can send a new quotation
          break;
        }
        case 'start_service': {
          if (!current.quote_approved) {
            throw new ApiError(
              400,
              'QUOTE_NOT_APPROVED',
              'Consumer must accept the quotation before work can start.'
            );
          }
          nextStatus = 'In Progress';
          break;
        }
        case 'complete_job': {
          if (current.status !== 'In Progress') {
            throw new ApiError(400, 'INVALID_STATE', 'Only an In Progress job can be completed.');
          }
          nextStatus = 'Completed';
          break;
        }
        case 'reject_request': {
          if (['In Progress', 'Completed'].includes(current.status)) {
            throw new ApiError(
              400,
              'INVALID_STATE',
              'Cannot reject a job that is already in progress or completed.'
            );
          }
          nextStatus = 'Rejected';
          break;
        }
        case 'submit_review': {
          if (current.status !== 'Completed') {
            throw new ApiError(400, 'INVALID_STATE', 'Only completed jobs can be reviewed.');
          }
          nextReviewSubmitted = true;
          break;
        }
        default:
          throw new ApiError(400, 'INVALID_ACTION', `Unknown action '${action}'.`);
      }
    }

    // Allow ALLOWED_STATUSES check while also permitting 'Approved' and 'Rejected'
    const validStatuses = new Set([...ALLOWED_STATUSES, 'Approved', 'Rejected']);
    if (nextStatus && !validStatuses.has(nextStatus)) {
      throw new ApiError(
        400,
        'INVALID_STATUS',
        `Status must be one of: ${Array.from(validStatuses).join(', ')}`
      );
    }

    // Guard direct status updates trying to skip quotation approval
    if (!action && status === 'In Progress' && !nextQuoteApproved) {
      throw new ApiError(
        400,
        'QUOTE_NOT_APPROVED',
        'Consumer must accept the quotation before work can start.'
      );
    }

    await pool.query(
      `UPDATE service_requests
       SET vendor_id = $1,
           address = $2,
           description = $3,
           scheduled_slot = $4,
           status = $5,
           quote_amount = $6,
           quote_approved = $7,
           review_submitted = $8,
           rating = $9,
           feedback = $10,
           updated_at = NOW()
       WHERE job_id = $11`,
      [
        vendorId ?? current.vendor_id,
        address ?? current.address,
        description ?? current.description,
        date ?? current.scheduled_slot,
        nextStatus,
        nextQuoteAmount,
        nextQuoteApproved,
        nextReviewSubmitted,
        rating !== undefined ? Number(rating) : current.rating,
        feedback !== undefined ? feedback : current.feedback,
        jobId,
      ]
    );

    const fullRow = await pool.query(
      `SELECT sr.*, v.name AS vendor_name, u.full_name AS consumer_name
       FROM service_requests sr
       LEFT JOIN vendors v ON sr.vendor_id = v.vendor_id
       LEFT JOIN users u ON sr.consumer_id = u.user_id
       WHERE sr.job_id = $1`,
      [jobId]
    );

    const job = await formatJobWithMessages(fullRow.rows[0]);
    res.status(200).json({ success: true, data: job });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/jobs/:jobId (DELETE)
exports.deleteJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const deleted = await pool.query(
      `DELETE FROM service_requests WHERE job_id = $1 RETURNING job_id`,
      [jobId]
    );
    if (deleted.rows.length === 0) {
      throw new ApiError(404, 'JOB_NOT_FOUND', `Service request '${jobId}' does not exist or was already deleted.`);
    }
    res.status(200).json({
      success: true,
      message: `Service request '${jobId}' and its associated messages were deleted.`,
      deletedId: jobId,
    });
  } catch (err) {
    next(err);
  }
};

// POST /api/jobs/:jobId/messages (CREATE Chat Message)
exports.postMessage = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const { sender, text } = req.body;

    if (!sender || !['consumer', 'vendor'].includes(sender)) {
      throw new ApiError(400, 'INVALID_SENDER', 'Sender must be consumer or vendor.');
    }
    if (!text || !text.trim()) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Message text cannot be empty.');
    }

    const jobCheck = await pool.query(`SELECT job_id FROM service_requests WHERE job_id = $1`, [jobId]);
    if (jobCheck.rows.length === 0) {
      throw new ApiError(404, 'JOB_NOT_FOUND', `Cannot send message: job '${jobId}' not found.`);
    }

    const msgRes = await pool.query(
      `INSERT INTO job_messages (job_id, sender, message_text)
       VALUES ($1, $2, $3)
       RETURNING message_id AS id, sender, message_text AS text, sent_at AS "sentAt"`,
      [jobId, sender, text.trim()]
    );

    res.status(201).json({ success: true, data: msgRes.rows[0] });
  } catch (err) {
    next(err);
  }
};

// POST /api/surveys (CREATE Feedback Survey Submission)
exports.submitSurvey = async (req, res, next) => {
  try {
    const { userType, device, ratings, overallAverage, openEnded = {} } = req.body;
    if (!userType || !device || !ratings) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'User type, device platform, and ratings are required.');
    }

    const result = await pool.query(
      `INSERT INTO feedback_surveys
       (user_type, device_platform, ratings, overall_average, most_useful, issues_faced, future_suggestions)
       VALUES ($1, $2, $3::jsonb, $4, $5, $6, $7)
       RETURNING survey_id AS id, submitted_at AS "submittedAt"`,
      [
        userType,
        device,
        JSON.stringify(ratings),
        Number(overallAverage) || 0,
        openEnded.mostUseful || '',
        openEnded.issuesFaced || '',
        openEnded.futureSuggestions || '',
      ]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
};