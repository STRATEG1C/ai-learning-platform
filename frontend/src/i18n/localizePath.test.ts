import { describe, expect, it } from 'vitest';
import { localizePath } from '@/i18n/localizePath';

describe('localizePath', () => {
  it('replaces an unsupported locale-like first segment', () => {
    expect(localizePath('/de/settings', 'en')).toBe('/en/settings');
    expect(localizePath('/pt-BR/python-basics/setup', 'en')).toBe('/en/python-basics/setup');
    expect(localizePath('/de', 'en')).toBe('/en');
  });

  it('prepends the locale when the first segment is not locale-like', () => {
    expect(localizePath('/python-basics', 'en')).toBe('/en/python-basics');
    expect(localizePath('/python-basics/setup', 'en')).toBe('/en/python-basics/setup');
    expect(localizePath('/profile', 'en')).toBe('/en/profile');
  });

  it('handles the root path', () => {
    expect(localizePath('/', 'en')).toBe('/en');
  });

  it('keeps a trailing slash after a prepended locale', () => {
    expect(localizePath('/python-basics/', 'en')).toBe('/en/python-basics/');
    expect(localizePath('/de/', 'en')).toBe('/en');
  });
});
