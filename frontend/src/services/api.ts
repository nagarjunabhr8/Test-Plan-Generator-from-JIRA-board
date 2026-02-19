import axios, { AxiosError } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 70000, // 70 seconds timeout (longer than backend 60s to get proper error messages)
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const responseData = error.response?.data as any;
    
    // Handle specific HTTP status codes
    if (error.response?.status === 404) {
      return Promise.reject(new Error('API endpoint not found. Please check your configuration.'));
    }
    if (error.response?.status === 401) {
      return Promise.reject(new Error('Invalid credentials. Please check your API keys.'));
    }
    if (error.response?.status === 403) {
      return Promise.reject(new Error('Access denied. Please check your permissions.'));
    }
    if (error.response?.status === 500) {
      return Promise.reject(new Error('Server error. Please try again later.'));
    }
    
    const message = responseData?.error || responseData?.message || error.message || 'An error occurred';
    return Promise.reject(new Error(message));
  }
);

// Settings API
export const settingsApi = {
  get: () => api.get('/settings'),
  saveJira: (data: any) => api.post('/settings/jira', data),
  testJira: (data: any) => api.post('/settings/jira/test', data),
  getJiraStatus: () => api.get('/settings/jira/status'),
  saveLLM: (data: any) => api.post('/settings/llm', data),
  testGroq: (apiKey: string) => api.post('/settings/llm/test-groq', { apiKey }),
  testOllama: (baseUrl: string) => api.post('/settings/llm/test-ollama', { baseUrl }),
  getOllamaModels: () => api.get('/settings/llm/models'),
  setDefaultTemplate: (templateId: string) => api.post('/settings/default-template', { templateId }),
};

// JIRA API
export const jiraApi = {
  fetchTicket: (ticketId: string) => api.post('/jira/fetch', { ticketId }),
  getRecent: () => api.get('/jira/recent'),
};

// Templates API
export const templatesApi = {
  getAll: () => api.get('/templates'),
  get: (id: string) => api.get(`/templates/${id}`),
  getDefault: () => api.get('/templates/default/current'),
  upload: (file: File, name: string) => {
    const formData = new FormData();
    formData.append('pdf', file);
    formData.append('name', name);
    return api.post('/templates/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  delete: (id: string) => api.delete(`/templates/${id}`),
};

// Test Plan API
export const testPlanApi = {
  generate: (ticketId: string, templateId?: string, provider?: 'groq' | 'ollama') =>
    api.post('/testplan/generate', { ticketId, templateId, provider }),
  export: (content: string, format: 'markdown' | 'text') =>
    api.post('/testplan/export', { content, format }, { responseType: 'blob' }),
};

export default api;
