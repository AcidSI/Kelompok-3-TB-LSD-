
import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Menambahkan JWT token pada setiap request jika tersedia
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('temudosen_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config?.url?.includes('/auth/login')
    ) {
      localStorage.removeItem('temudosen_token');
      window.dispatchEvent(new Event('temudosen:unauthorized'));
    }

    return Promise.reject(error);
  },
);

export default api;
