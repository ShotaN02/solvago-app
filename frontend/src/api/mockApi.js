/**
 * @file mockApi.js
 * @description Frontend REST API client connecting React components to the
 * Solvago Express + Cloud PostgreSQL backend.
 */

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://solvago-app.onrender.com/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const rawText = await response.text();
  let payload = {};

  if (rawText) {
    try {
      payload = JSON.parse(rawText);
    } catch {
      throw new Error(
        `Server returned non-JSON response (HTTP ${response.status}): ${rawText.slice(0, 100)}`
      );
    }
  }

  if (!response.ok || payload.success === false) {
    throw new Error(
      payload?.error?.message || `Request failed with status HTTP ${response.status}`
    );
  }

  return payload;
}

export const solvagoApi = {
  // Authentication & Session
  async login({ email, password, role }) {
    const res = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, role }),
    });
    return res.data;
  },

  async register({ full_name, email, password, role, phone, service_id, hourly_rate, bio }) {
    const res = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        full_name,
        email,
        password,
        role,
        phone,
        service_id,
        hourly_rate,
        bio,
      }),
    });
    return res.data;
  },

  async getUserById(userId) {
    const res = await request(`/users/${userId}`);
    return res.data;
  },

  async updateProfile(userId, profileData) {
    const res = await request(`/users/${userId}/profile`, {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
    return res.data;
  },

  // Services & Vendors Directory
  async getServices() {
    const res = await request('/services');
    return res.data;
  },

  async getVendors(serviceId = null) {
    const query = serviceId ? `?service_id=${encodeURIComponent(serviceId)}` : '';
    const res = await request(`/vendors${query}`);
    return res.data;
  },

  async getVendorById(vendorId) {
    const res = await request(`/vendors/${vendorId}`);
    return res.data;
  },

  // Service Requests / Bookings / Jobs
  async getJobs(filters = {}) {
    const params = new URLSearchParams();
    if (filters.consumer_id) params.append('consumer_id', filters.consumer_id);
    if (filters.vendor_id) params.append('vendor_id', filters.vendor_id);
    if (filters.status) params.append('status', filters.status);

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await request(`/jobs${query}`);
    return res.data;
  },

  async createJob(bookingData) {
    const res = await request('/jobs', {
      method: 'POST',
      body: JSON.stringify(bookingData),
    });
    return res.data;
  },

  async updateJobStatus(jobId, statusData) {
    const res = await request(`/jobs/${jobId}/status`, {
      method: 'PATCH',
      body: JSON.stringify(statusData),
    });
    return res.data;
  },

  async cancelJob(jobId) {
    const res = await request(`/jobs/${jobId}`, {
      method: 'DELETE',
    });
    return res.data;
  },

  // Feedback & Ratings
  async submitFeedback(feedbackData) {
    const res = await request('/feedback', {
      method: 'POST',
      body: JSON.stringify(feedbackData),
    });
    return res.data;
  },
};

export default solvagoApi;