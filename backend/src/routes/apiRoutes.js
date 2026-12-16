/**
 * @file apiRoutes.js
 * @description RESTful API route definitions for Solvago.
 */
const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/solvagoController');

// Authentication & Profile Management (Consumer & Vendor)
router.post('/auth/login', ctrl.authenticate);
router.post('/auth/signup', ctrl.authenticate);
router.patch('/users/profile', ctrl.updateUserProfile);

// Catalog & Live Database Vendors
router.get('/services', ctrl.getServices);
router.get('/vendors', ctrl.getVendors);

// Service Requests Full CRUD Endpoints (Create, Read, Update/Cancel/Reject, Delete)
router.get('/jobs', ctrl.getAllJobs);
router.get('/jobs/:jobId', ctrl.getJobById);
router.post('/jobs', ctrl.createJob);
router.patch('/jobs/:jobId', ctrl.updateJob);
router.delete('/jobs/:jobId', ctrl.deleteJob);

// Two-Way Messaging Endpoint
router.post('/jobs/:jobId/messages', ctrl.postMessage);

// User Feedback Survey Endpoint (Section 5)
router.post('/surveys', ctrl.submitSurvey);

module.exports = router;