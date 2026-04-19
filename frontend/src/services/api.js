import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || '';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// Attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 — refresh or redirect to login
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_URL}/api/auth/refresh`, {}, {
            headers: { Authorization: `Bearer ${refreshToken}` },
          });
          localStorage.setItem('access_token', data.access_token);
          original.headers.Authorization = `Bearer ${data.access_token}`;
          return api(original);
        } catch {
          localStorage.clear();
          window.location.href = '/login';
        }
      } else {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// Auth
export const authApi = {
  login: (data) => api.post('/api/auth/login', data),
  register: (data) => api.post('/api/auth/register', data),
  me: () => api.get('/api/auth/me'),
  updateMe: (data) => api.put('/api/auth/me', data),
  refresh: (token) => api.post('/api/auth/refresh', {}, {
    headers: { Authorization: `Bearer ${token}` },
  }),
};

// Posts
export const postsApi = {
  list: (params) => api.get('/api/posts/', { params }),
  get: (id) => api.get(`/api/posts/${id}`),
  create: (data) => api.post('/api/posts/', data),
  update: (id, data) => api.put(`/api/posts/${id}`, data),
  delete: (id) => api.delete(`/api/posts/${id}`),
  stats: () => api.get('/api/posts/stats'),
};

// Drafts
export const draftsApi = {
  list: (params) => api.get('/api/drafts/', { params }),
  get: (id) => api.get(`/api/drafts/${id}`),
  create: (data) => api.post('/api/drafts/', data),
  update: (id, data) => api.put(`/api/drafts/${id}`, data),
  delete: (id) => api.delete(`/api/drafts/${id}`),
};

// Scheduled
export const scheduledApi = {
  list: (params) => api.get('/api/scheduled/', { params }),
  get: (id) => api.get(`/api/scheduled/${id}`),
  create: (data) => api.post('/api/scheduled/', data),
  update: (id, data) => api.put(`/api/scheduled/${id}`, data),
  cancel: (id) => api.delete(`/api/scheduled/${id}`),
  calendar: (params) => api.get('/api/scheduled/calendar', { params }),
};

// Analytics
export const analyticsApi = {
  overview: (params) => api.get('/api/analytics/overview', { params }),
  byPlatform: (params) => api.get('/api/analytics/by-platform', { params }),
  topPosts: (params) => api.get('/api/analytics/top-posts', { params }),
};

// Generate
export const generateApi = {
  content: (data) => api.post('/api/generate/content', data),
  hashtags: (data) => api.post('/api/generate/hashtags', data),
  improve: (data) => api.post('/api/generate/improve', data),
};

// Teams
export const teamsApi = {
  list: () => api.get('/api/teams'),
  get: (id) => api.get(`/api/teams/${id}`),
  create: (data) => api.post('/api/teams', data),
  update: (id, data) => api.put(`/api/teams/${id}`, data),
  delete: (id) => api.delete(`/api/teams/${id}`),
  addMember: (teamId, data) => api.post(`/api/teams/${teamId}/members`, data),
  updateMember: (teamId, memberId, data) => api.put(`/api/teams/${teamId}/members/${memberId}`, data),
  removeMember: (teamId, memberId) => api.delete(`/api/teams/${teamId}/members/${memberId}`),
};

// Approvals
export const approvalsApi = {
  list: (params) => api.get('/api/approvals', { params }),
  get: (id) => api.get(`/api/approvals/${id}`),
  create: (data) => api.post('/api/approvals', data),
  update: (id, data) => api.put(`/api/approvals/${id}`, data),
  delete: (id) => api.delete(`/api/approvals/${id}`),
  addComment: (id, data) => api.post(`/api/approvals/${id}/comments`, data),
  deleteComment: (approvalId, commentId) => api.delete(`/api/approvals/${approvalId}/comments/${commentId}`),
};

// Templates
export const templatesApi = {
  list: (params) => api.get('/api/templates', { params }),
  get: (id) => api.get(`/api/templates/${id}`),
  create: (data) => api.post('/api/templates', data),
  update: (id, data) => api.put(`/api/templates/${id}`, data),
  delete: (id) => api.delete(`/api/templates/${id}`),
  use: (id, variables) => api.post(`/api/templates/${id}/use`, { variables }),
  categories: () => api.get('/api/templates/categories'),
};

// Social Listeners
export const listenersApi = {
  list: () => api.get('/api/listeners'),
  get: (id) => api.get(`/api/listeners/${id}`),
  create: (data) => api.post('/api/listeners', data),
  delete: (id) => api.delete(`/api/listeners/${id}`),
  refresh: (id) => api.post(`/api/listeners/${id}/refresh`),
  dashboard: () => api.get('/api/listeners/dashboard'),
};

// Notifications
export const notificationsApi = {
  list: (params) => api.get('/api/notifications', { params }),
  markRead: (data) => api.post('/api/notifications/mark-read', data),
  delete: (id) => api.delete(`/api/notifications/${id}`),
  unreadCount: () => api.get('/api/notifications/unread-count'),
};

// Hashtags
export const hashtagsApi = {
  trending: (params) => api.get('/api/hashtags/trending', { params }),
  suggest: (data) => api.post('/api/hashtags/suggest', data),
  analyze: (data) => api.post('/api/hashtags/analyze', data),
};

// Bulk Upload
export const bulkApi = {
  upload: (formData) => api.post('/api/bulk/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  uploadJson: (data) => api.post('/api/bulk/upload', data),
  template: () => api.get('/api/bulk/template'),
  history: () => api.get('/api/bulk/history'),
};

// Content Comparison
export const comparisonApi = {
  comparePosts: (postIds) => api.post('/api/comparison/posts', { post_ids: postIds }),
};

// Generic helper methods (used by Iteration 2 components)
export const apiGet = (url, params) =>
  api.get(url, { params }).then(r => r.data);

export const apiPost = (url, data) =>
  api.post(url, data).then(r => r.data);

export const apiPut = (url, data) =>
  api.put(url, data).then(r => r.data);

export const apiDelete = (url) =>
  api.delete(url).then(r => r.data);

export default api;
