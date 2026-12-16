/**
 * @file mockApi.js
 * @description REST API client connecting the Solvago React frontend directly to the
 * Node.js/Express backend & Managed Cloud PostgreSQL database (Supabase / Amazon RDS).
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const INITIAL_JOB_STATE = null;

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const payload = await response.json();
  if (!response.ok || payload.success === false) {
    throw new Error(payload?.error?.message || `HTTP ${response.status}`);
  }
  return payload;
}

export const solvagoApi = {
  /**
   * POST /api/auth/login or /api/auth/signup
   */
  authenticateUser: async (authMode, role, credentials) => {
    try {
      const endpoint = authMode === 'signup' ? '/auth/signup' : '/auth/login';
      return await request(endpoint, {
        method: 'POST',
        body: JSON.stringify({ authMode, role, ...credentials }),
      });
    } catch (err) {
      return {
        success: false,
        message: err.message || 'Authentication failed. Please check your credentials.',
      };
    }
  },

  /**
   * PATCH /api/users/profile (Initial Onboarding & Profile Editing for Consumer & Vendor)
   */
  updateUserProfile: async (profilePayload) => {
    return await request('/users/profile', {
      method: 'PATCH',
      body: JSON.stringify(profilePayload),
    });
  },

  /**
   * GET /api/services (READ live service categories + DB vendor counts)
   */
  getServices: async () => {
    const res = await request('/services');
    return res.data;
  },

  /**
   * GET /api/vendors?category=:categoryId (READ live database vendors only)
   */
  getVendorsByCategory: async (categoryId) => {
    const query = categoryId ? `?category=${encodeURIComponent(categoryId)}` : '';
    const res = await request(`/vendors${query}`);
    return res.data;
  },

  /**
   * GET /api/jobs (READ all jobs from Cloud DB)
   */
  getAllJobs: async () => {
    const res = await request('/jobs');
    return res.data;
  },

  /**
   * GET /api/jobs/:jobId (READ one job from Cloud DB)
   */
  getJobById: async (jobId) => {
    const res = await request(`/jobs/${encodeURIComponent(jobId)}`);
    return res.data;
  },

  /**
   * POST /api/jobs (CREATE new service booking in Cloud DB)
   */
  createJob: async (jobPayload) => {
    const res = await request('/jobs', {
      method: 'POST',
      body: JSON.stringify(jobPayload),
    });
    return res.data;
  },

  /**
   * PATCH /api/jobs/:jobId (UPDATE quote, status, cancel, reject, review)
   */
  updateJob: async (jobId, updates) => {
    const res = await request(`/jobs/${encodeURIComponent(jobId)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return res.data;
  },

  /**
   * DELETE /api/jobs/:jobId (DELETE job record)
   */
  deleteJob: async (jobId) => {
    return await request(`/jobs/${encodeURIComponent(jobId)}`, {
      method: 'DELETE',
    });
  },

  /**
   * POST /api/jobs/:jobId/messages (CREATE chat message)
   */
  sendMessage: async (jobId, sender, text) => {
    const res = await request(`/jobs/${encodeURIComponent(jobId)}/messages`, {
      method: 'POST',
      body: JSON.stringify({ sender, text }),
    });
    return res.data;
  },

  /**
   * POST /api/surveys (CREATE survey submission)
   */
  submitSurvey: async (surveyPayload) => {
    const res = await request('/surveys', {
      method: 'POST',
      body: JSON.stringify(surveyPayload),
    });
    return res.data;
  },
};