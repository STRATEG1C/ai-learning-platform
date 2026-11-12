import { useEffect } from 'react';
import { useSettingsStore } from '@/features/settings/settingsStore';

/** Mirrors the theme setting onto <html data-theme>. 'system' removes the attribute. */
export function useApplyTheme(): void {
  const theme = useSettingsStore((state) => state.theme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') {
      delete root.dataset.theme;
    } else {
      root.dataset.theme = theme;
    }
  }, [theme]);
}
