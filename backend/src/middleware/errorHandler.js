/**
 * @file errorHandler.js
 * @description Centralized Express error handling & standardized JSON envelope middleware.
 */
class ApiError extends Error {
  constructor(statusCode, code, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

function notFoundHandler(req, res, next) {
  next(new ApiError(404, 'ROUTE_NOT_FOUND', `Endpoint ${req.method} ${req.originalUrl} does not exist.`));
}

function errorHandler(err, req, res, next) {
  // Handle PostgreSQL constraint errors cleanly
  if (err.code === '23505') {
    return res.status(409).json({
      success: false,
      error: { code: 'DUPLICATE_RESOURCE', message: 'A record with this unique identifier already exists.' },
    });
  }
  if (err.code === '23503') {
    return res.status(400).json({
      success: false,
      error: { code: 'INVALID_REFERENCE', message: 'Referenced vendor, service, or job ID does not exist.' },
    });
  }
  if (err.code === '23514') {
    return res.status(400).json({
      success: false,
      error: { code: 'CHECK_CONSTRAINT_FAILED', message: 'One or more field values violate allowed constraints.' },
    });
  }

  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_SERVER_ERROR';
  const message = err.message || 'An unexpected server error occurred.';

  if (statusCode >= 500) {
    console.error(`[Server Error] ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(err.details ? { details: err.details } : {}),
    },
  });
}

module.exports = { ApiError, notFoundHandler, errorHandler };
