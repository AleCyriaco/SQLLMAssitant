import { create } from 'zustand';

type Theme = 'light' | 'dark';

interface ThemeState {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: (localStorage.getItem('sqllm-theme') as Theme) || 'dark',
  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('sqllm-theme', next);
    set({ theme: next });
  },
  setTheme: (theme) => {
    localStorage.setItem('sqllm-theme', theme);
    set({ theme });
  },
}));
