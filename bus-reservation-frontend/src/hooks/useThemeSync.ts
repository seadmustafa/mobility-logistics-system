import { useEffect } from 'react';
import { usePreferencesStore } from '@/stores/preferencesStore';

/** Applies LIGHT/DARK/SYSTEM to <html data-theme>, following the OS setting for SYSTEM. */
export function useThemeSync(): void {
  const theme = usePreferencesStore((s) => s.theme);
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = theme === 'DARK' || (theme === 'SYSTEM' && !!media?.matches);
      root.setAttribute('data-theme', dark ? 'dark' : 'light');
    };
    apply();
    if (theme !== 'SYSTEM' || !media) return;
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
}
