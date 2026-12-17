/**
 * @file mockApi.js
 * @description Centralized REST API client for Solvago frontend.
 */

const RAW_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://solvago-app.onrender.com/api';

const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await response.text();
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload?.error?.message ||
      payload?.message ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

export const solvagoApi = {
  async health() {
    return request('/health');
  },

  // --- Auth ---
  async authenticateUser(authMode, role, formData) {
    try {
      const endpoint = authMode === 'signup' ? '/auth/signup' : '/auth/login';
      const res = await request(endpoint, {
        method: 'POST',
        body: JSON.stringify({ ...formData, role }),
      });
      return { success: true, user: res.data || res.user || res };
    } catch (err) {
      return { success: false, message: err.message || 'Authentication failed.' };
    }
  },

  async login(email, password, role) {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, role }),
    });
    return res.data;
  },

  async signup(userData) {
    const res = await request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    return res.data;
  },

  // --- Profile ---
  async updateUserProfile(userIdOrData, maybeProfileData) {
    const isSingleArg = typeof userIdOrData === 'object' && userIdOrData !== null;
    const payload = isSingleArg ? userIdOrData : maybeProfileData || {};
    const id = isSingleArg ? (payload.id || payload.userId) : userIdOrData;

    const res = await request(`/users/${encodeURIComponent(id)}/profile`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return res.data || res;
  },

  // --- Services & Vendors ---
  async getServices() {
    const res = await request('/services');
    return res.data || [];
  },

  async getVendors(category = '') {
    const raw = typeof category === 'string' ? category : category?.id || '';
    const cleanCategory = raw.trim().toLowerCase();
    const query = cleanCategory ? `?category=${encodeURIComponent(cleanCategory)}` : '';
    const res = await request(`/vendors${query}`);
    return res.data || [];
  },

  async getVendorsByCategory(category = '') {
    return this.getVendors(category);
  },

  // --- Jobs ---
  async getJobs() {
    const res = await request('/jobs');
    return res.data || [];
  },

  async getAllJobs() {
    return this.getJobs();
  },

  async getJobById(jobId) {
    const res = await request(`/jobs/${jobId}`);
    return res.data;
  },

  async createJob(jobData) {
    const res = await request('/jobs', {
      method: 'POST',
      body: JSON.stringify(jobData),
    });
    return res.data;
  },

  async updateJob(jobId, updates) {
    const res = await request(`/jobs/${jobId}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
    return res.data;
  },

  async updateJobAction(jobId, action, extra = {}) {
    return this.updateJob(jobId, { action, ...extra });
  },

  async deleteJob(jobId) {
    const res = await request(`/jobs/${jobId}`, {
      method: 'DELETE',
    });
    return res.data;
  },

  async cancelJob(jobId) {
    return this.deleteJob(jobId);
  },

  // --- Chat ---
  async sendMessage(jobId, sender, text) {
    const res = await request(`/jobs/${jobId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ sender, text }),
    });
    return res.data;
  },
};

export default solvagoApi;