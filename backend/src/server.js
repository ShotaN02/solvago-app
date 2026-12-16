/**
 * @file server.js
 * @description Express entry point for Solvago Backend REST API.
 */
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const pool = require('./db/pool');
const apiRoutes = require('./routes/apiRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '1mb' }));

// Health check endpoint (verifies Express + Cloud PostgreSQL connectivity)
app.get('/api/health', async (req, res, next) => {
  try {
    const dbCheck = await pool.query('SELECT NOW() AS server_time');
    res.status(200).json({
      success: true,
      service: 'Solvago Cloud API',
      database: 'Connected (PostgreSQL)',
      timestamp: dbCheck.rows[0].server_time,
    });
  } catch (err) {
    next(err);
  }
});

// Mount REST API routes
app.use('/api', apiRoutes);

// 404 and Centralized Error Handling Middleware
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`[Solvago API] Running on http://localhost:${PORT}`);
});
