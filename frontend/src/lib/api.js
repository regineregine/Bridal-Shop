import axios from 'axios';

// Set VITE_API_URL to the Laravel origin, e.g. https://api.example.com (no trailing /api).
const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '');

export const TOKEN_KEY = 'promise_token';

const api = axios.create({
  baseURL: `${API_ORIGIN}/api`,
  headers: { Accept: 'application/json' },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized = null;
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY) && onUnauthorized) {
      onUnauthorized();
    }
    return Promise.reject(error);
  },
);

/** A readable message from a failed request: the first validation error, the server message, or a fallback. */
export function errorMessage(error, fallback = 'Something went wrong. Try again in a moment.') {
  const data = error?.response?.data;
  if (data?.errors) {
    const first = Object.values(data.errors)[0];
    if (Array.isArray(first) && first[0]) return first[0];
  }
  if (data?.message && error.response.status < 500) return data.message;
  if (!error?.response) return 'We can\'t reach the atelier right now. Check your connection and try again.';
  return fallback;
}

/** Field errors from a Laravel 422 response, flattened to { field: message }. */
export function fieldErrors(error) {
  const errs = error?.response?.data?.errors || {};
  return Object.fromEntries(Object.entries(errs).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
}

export { API_ORIGIN };
export default api;
