import { create } from 'zustand';

const getInitialDark = () => {
  if (typeof window === 'undefined') return false;
  const saved = localStorage.getItem('theme_mode');
  if (saved) return saved === 'dark';
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches || false;
};

const applyThemeClass = (isDark) => {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', isDark);
};

const initialDark = getInitialDark();
applyThemeClass(initialDark);

export const useThemeStore = create((set) => ({
  isDark: initialDark,
  toggleTheme: () =>
    set((state) => {
      const next = !state.isDark;
      localStorage.setItem('theme_mode', next ? 'dark' : 'light');
      applyThemeClass(next);
      return { isDark: next };
    }),
}));
