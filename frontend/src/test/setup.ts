import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { i18n } from '@/i18n';
import { useSettingsStore } from '@/features/settings/settingsStore';

beforeEach(async () => {
  localStorage.clear();
  useSettingsStore.setState({ theme: 'system', locale: null, preferredView: 'map' });
  delete document.documentElement.dataset.theme;
  await i18n.changeLanguage('en');
});

afterEach(() => {
  cleanup();
});
