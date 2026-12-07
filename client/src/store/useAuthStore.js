import { create } from 'zustand';
import { authApi, setUnauthorizedHandler } from '../services/api';
import { useCartStore } from './useCartStore';
import { useToastStore } from './useToastStore';

const storedUser = (() => {
  try {
    const raw = localStorage.getItem('auth_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
})();

const storedToken = localStorage.getItem('auth_token') || null;

export const useAuthStore = create((set, get) => ({
  user: storedUser,
  token: storedToken,
  isAuthenticated: Boolean(storedToken && storedUser),
  isCheckingAuth: Boolean(storedToken),

  login: async (credentials) => {
    const { user, token } = await authApi.login(credentials);
    localStorage.setItem('auth_token', token);
    localStorage.setItem('auth_user', JSON.stringify(user));
    set({ user, token, isAuthenticated: true, isCheckingAuth: false });
    await useCartStore.getState().fetchCart();
    return user;
  },

  register: async (payload) => {
    const { user, token } = await authApi.register(payload);
    localStorage.setItem('auth_token', token);
    localStorage.setItem('auth_user', JSON.stringify(user));
    set({ user, token, isAuthenticated: true, isCheckingAuth: false });
    await useCartStore.getState().fetchCart();
    return user;
  },

  logout: (reason) => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    useCartStore.getState().resetLocalCart();
    set({ user: null, token: null, isAuthenticated: false, isCheckingAuth: false });
    if (reason) {
      useToastStore.getState().addToast({
        type: 'info',
        title: 'Session ended',
        message: reason,
      });
    }
  },

  hydrateSession: async () => {
    const token = get().token;
    if (!token) {
      set({ isCheckingAuth: false });
      return;
    }
    try {
      const { user } = await authApi.me();
      localStorage.setItem('auth_user', JSON.stringify(user));
      set({ user, isAuthenticated: true, isCheckingAuth: false });
      await useCartStore.getState().fetchCart();
    } catch {
      get().logout();
    }
  },
}));

setUnauthorizedHandler(() => {
  const { isAuthenticated, logout } = useAuthStore.getState();
  if (isAuthenticated || localStorage.getItem('auth_token')) {
    logout('Your session expired. Please sign in again.');
  }
});
