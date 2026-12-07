import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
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
    const status = error.response?.status;
    const reqUrl = error.config?.url || '';
    const isAuthEndpoint = reqUrl.includes('/auth/login') || reqUrl.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint && unauthorizedHandler) {
      unauthorizedHandler();
    }

    const message =
      error.response?.data?.error?.message ||
      error.message ||
      'Something went wrong. Please try again.';

    const normalizedError = new Error(message);
    normalizedError.status = status;
    normalizedError.code = error.response?.data?.error?.code || 'REQUEST_ERROR';
    normalizedError.details = error.response?.data?.error?.details || null;
    return Promise.reject(normalizedError);
  }
);

export const authApi = {
  login: async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    return data.data;
  },
  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data.data;
  },
  me: async () => {
    const { data } = await api.get('/auth/me');
    return data.data;
  },
};

export const catalogApi = {
  list: async (params = {}) => {
    const { data } = await api.get('/products', { params });
    return data.data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/products/${id}`);
    return data.data;
  },
  create: async (payload) => {
    const { data } = await api.post('/products', payload);
    return data.data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/products/${id}`, payload);
    return data.data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/products/${id}`);
    return data.data;
  },
};

export const cartApi = {
  get: async () => {
    const { data } = await api.get('/cart');
    return data.data;
  },
  addItem: async (productId, quantity = 1) => {
    const { data } = await api.post('/cart/items', { productId, quantity });
    return data.data;
  },
  updateItem: async (productId, quantity) => {
    const { data } = await api.patch(`/cart/items/${productId}`, { quantity });
    return data.data;
  },
  removeItem: async (productId) => {
    const { data } = await api.delete(`/cart/items/${productId}`);
    return data.data;
  },
  clear: async () => {
    const { data } = await api.delete('/cart');
    return data.data;
  },
};

export const orderApi = {
  create: async (payload, idempotencyKey) => {
    const { data } = await api.post('/orders', payload, {
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    });
    return data.data;
  },
  listMine: async () => {
    const { data } = await api.get('/orders');
    return data.data;
  },
  listAllAdmin: async () => {
    const { data } = await api.get('/orders/admin/all');
    return data.data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/orders/${id}`);
    return data.data;
  },
  updateStatus: async (id, payload) => {
    const { data } = await api.patch(`/orders/${id}/status`, payload);
    return data.data;
  },
};

export const paymentApi = {
  simulate: async (payload, idempotencyKey) => {
    const { data } = await api.post('/payments/simulate', payload, {
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
    });
    return data.data;
  },
};

export default api;
