import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { i18n } from '@/i18n';
import { EMPTY_PROGRESS } from '@/domain/progress';
import { useProgressStore } from '@/features/progress/progressStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { installIntersectionObserver } from '@/test/intersectionObserver';
import {
  DEFAULT_VIEWPORT_WIDTH,
  installMatchMedia,
  setHoverCapable,
  setViewportWidth,
} from '@/test/matchMedia';
import { installResizeObserver, resetObservedWidth } from '@/test/resizeObserver';

// jsdom has no layout, so scrolling does nothing there. Tests that care replace these mocks.
window.scrollTo = vi.fn();
Element.prototype.scrollIntoView = vi.fn();

// jsdom has no matchMedia. This one follows setViewportWidth(), a desktop width by default.
installMatchMedia();

// jsdom has no layout, so these observers are mocks: every element is 880px wide, and
// nothing is "on screen" unless a test says so (see test/resizeObserver.ts, intersectionObserver.ts).
installResizeObserver();
installIntersectionObserver();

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
  setHoverCapable(true);
  resetObservedWidth();
  useSettingsStore.setState({
    theme: 'system',
    locale: null,
    preferredView: 'list',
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
