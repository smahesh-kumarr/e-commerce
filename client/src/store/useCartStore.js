import { create } from 'zustand';
import { cartApi } from '../services/api';
import { useToastStore } from './useToastStore';

const EMPTY_SUMMARY = { subtotal: 0, tax: 0, shipping: 0, total: 0 };

export const useCartStore = create((set) => ({
  items: [],
  itemCount: 0,
  summary: EMPTY_SUMMARY,
  isDrawerOpen: false,
  isLoading: false,

  openDrawer: () => set({ isDrawerOpen: true }),
  closeDrawer: () => set({ isDrawerOpen: false }),

  resetLocalCart: () =>
    set({
      items: [],
      itemCount: 0,
      summary: EMPTY_SUMMARY,
      isDrawerOpen: false,
      isLoading: false,
    }),

  fetchCart: async () => {
    if (!localStorage.getItem('auth_token')) return;
    set({ isLoading: true });
    try {
      const { cart } = await cartApi.get();
      set({
        items: cart.items,
        itemCount: cart.itemCount,
        summary: cart.summary,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  addItem: async (productId, quantity = 1, openDrawerOnAdd = true) => {
    set({ isLoading: true });
    try {
      const { cart } = await cartApi.addItem(productId, quantity);
      set({
        items: cart.items,
        itemCount: cart.itemCount,
        summary: cart.summary,
        isLoading: false,
        isDrawerOpen: openDrawerOnAdd,
      });
      useToastStore.getState().addToast({
        type: 'success',
        title: 'Added to bag',
        message: 'Your shopping bag has been updated.',
      });
      return cart;
    } catch (err) {
      set({ isLoading: false });
      useToastStore.getState().addToast({
        type: 'error',
        title: 'Could not add item',
        message: err.message,
      });
      throw err;
    }
  },

  updateQuantity: async (productId, quantity) => {
    set({ isLoading: true });
    try {
      const { cart } = await cartApi.updateItem(productId, quantity);
      set({
        items: cart.items,
        itemCount: cart.itemCount,
        summary: cart.summary,
        isLoading: false,
      });
      return cart;
    } catch (err) {
      set({ isLoading: false });
      useToastStore.getState().addToast({
        type: 'error',
        title: 'Update failed',
        message: err.message,
      });
      throw err;
    }
  },

  removeItem: async (productId) => {
    set({ isLoading: true });
    try {
      const { cart } = await cartApi.removeItem(productId);
      set({
        items: cart.items,
        itemCount: cart.itemCount,
        summary: cart.summary,
        isLoading: false,
      });
      return cart;
    } catch (err) {
      set({ isLoading: false });
      useToastStore.getState().addToast({
        type: 'error',
        title: 'Remove failed',
        message: err.message,
      });
      throw err;
    }
  },

  clearCart: async () => {
    set({ isLoading: true });
    try {
      const { cart } = await cartApi.clear();
      set({
        items: cart.items,
        itemCount: cart.itemCount,
        summary: cart.summary,
        isLoading: false,
      });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },
}));
