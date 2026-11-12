import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { i18n } from '@/i18n';
import { EMPTY_PROGRESS } from '@/domain/progress';
import { useProgressStore } from '@/features/progress/progressStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { DEFAULT_VIEWPORT_WIDTH, installMatchMedia, setViewportWidth } from '@/test/matchMedia';

// jsdom has no layout, so scrolling does nothing there. Tests that care replace these mocks.
window.scrollTo = vi.fn();
Element.prototype.scrollIntoView = vi.fn();

// jsdom has no matchMedia. This one follows setViewportWidth(), a desktop width by default.
installMatchMedia();

// jsdom has no <dialog>.showModal(). This minimal version is enough for our ConfirmDialog.
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
  this.setAttribute('open', '');
};
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  if (!this.hasAttribute('open')) return;
  this.removeAttribute('open');
  this.dispatchEvent(new Event('close'));
};

beforeEach(async () => {
  setViewportWidth(DEFAULT_VIEWPORT_WIDTH);
  useSettingsStore.setState({
    theme: 'system',
    locale: null,
    preferredView: 'map',
    expandedSections: null,
    listFilter: 'all',
  });
  useProgressStore.setState({ progress: EMPTY_PROGRESS, localChanges: 0 });
  localStorage.clear();
  sessionStorage.clear();
  delete document.documentElement.dataset.theme;
  await i18n.changeLanguage('en');
});

afterEach(() => {
  cleanup();
});
