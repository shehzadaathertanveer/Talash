import axios from 'axios';

export const TOKEN_KEY = 'talash_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach the JWT to every request when the user is logged in
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Turns any API / network error into a readable message
export const getApiError = (error, fallback = 'Something went wrong. Please try again.') => {
  const data = error?.response?.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) return data.errors.join(', ');
  return data?.message || error?.message || fallback;
};

export default api;
