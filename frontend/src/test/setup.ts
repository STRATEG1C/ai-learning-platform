import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { i18n } from '@/i18n';
import { useSettingsStore } from '@/features/settings/settingsStore';

// jsdom has no layout, so scrolling does nothing there. Tests that care replace these mocks.
window.scrollTo = vi.fn();
Element.prototype.scrollIntoView = vi.fn();

beforeEach(async () => {
  localStorage.clear();
  useSettingsStore.setState({ theme: 'system', locale: null, preferredView: 'map' });
  delete document.documentElement.dataset.theme;
  await i18n.changeLanguage('en');
});

afterEach(() => {
  cleanup();
});
