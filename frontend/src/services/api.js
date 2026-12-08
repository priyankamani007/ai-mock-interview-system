import axios from 'axios';

// API base URL - uses Vite proxy in development
const API = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — attach JWT token
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor — handle 401 (expired token)
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ==================== AUTH ====================
export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  getMe: () => API.get('/auth/me'),
  forgotPassword: (email) => API.post('/auth/forgot-password', { email }),
};

// ==================== INTERVIEWS ====================
export const interviewAPI = {
  start: (data) => API.post('/interviews/start', data),
  getQuestion: (interviewId) => API.get(`/interviews/${interviewId}/question`),
  submitAnswer: (interviewId, data) => API.post(`/interviews/${interviewId}/answer`, data),
  complete: (interviewId, data) => API.post(`/interviews/${interviewId}/complete`, data),
  getHistory: () => API.get('/interviews/history'),
  getById: (id) => API.get(`/interviews/${id}`),
};

// ==================== RESUME ====================
export const resumeAPI = {
  upload: (formData) => API.post('/resume/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  getData: () => API.get('/resume/data'),
};

// ==================== REPORTS ====================
export const reportAPI = {
  getAll: () => API.get('/reports/'),
  getById: (id) => API.get(`/reports/${id}`),
  downloadPDF: (id) => API.get(`/reports/${id}/pdf`, { responseType: 'blob' }),
};

// ==================== ADMIN ====================
export const adminAPI = {
  getUsers: () => API.get('/admin/users'),
  getAnalytics: () => API.get('/admin/analytics'),
  getQuestions: () => API.get('/admin/questions'),
  addQuestion: (data) => API.post('/admin/questions', data),
  updateQuestion: (id, data) => API.put(`/admin/questions/${id}`, data),
  deleteQuestion: (id) => API.delete(`/admin/questions/${id}`),
  getSessions: () => API.get('/admin/sessions'),
};

// ==================== USER ====================
export const userAPI = {
  updateProfile: (data) => API.put('/users/profile', data),
  updateSettings: (data) => API.put('/users/settings', data),
  getDashboard: () => API.get('/users/dashboard'),
  getAnalytics: () => API.get('/users/analytics'),
};

export default API;
