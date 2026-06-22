import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('algopilot_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('algopilot_token');
      localStorage.removeItem('algopilot_user');
      window.location.href = '/login';
    }
    return Promise.reject(err.response?.data?.error || { message: err.message });
  }
);

// Auth
export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  googleLogin: (idToken) => api.post('/auth/google', { idToken }),
  getMe: () => api.get('/auth/me'),
};

// Profile
export const profileApi = {
  get: () => api.get('/profile'),
  update: (data) => api.put('/profile', data),
  sync: () => api.post('/profile/sync'),
  getDashboard: () => api.get('/profile/dashboard'),
  getContests: (platform) => api.get('/profile/contests', { params: { platform } }),
};

// AI
export const aiApi = {
  // Roadmaps
  createRoadmap: (type) => api.post('/ai/roadmaps', { type }),
  getRoadmaps: () => api.get('/ai/roadmaps'),
  getRoadmap: (id) => api.get(`/ai/roadmaps/${id}`),
  updateProgress: (id, progress) => api.patch(`/ai/roadmaps/${id}/progress`, { progress }),

  // Recommendations
  getRecommendations: () => api.get('/ai/recommendations'),
  markRecommendation: (id, action) => api.patch(`/ai/recommendations/${id}`, { action }),

  // Contest analysis
  analyzeContests: () => api.get('/ai/contest-analysis'),

  // Chat
  getSessions: () => api.get('/ai/chat/sessions'),
  createSession: (title) => api.post('/ai/chat/sessions', { title }),
  getSession: (id) => api.get(`/ai/chat/sessions/${id}`),
  sendMessage: (sessionId, message) => api.post(`/ai/chat/sessions/${sessionId}/messages`, { message }),
  deleteSession: (id) => api.delete(`/ai/chat/sessions/${id}`),
};

export default api;
