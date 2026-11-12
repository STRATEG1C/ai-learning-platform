import { describe, expect, it } from 'vitest';
import { resolveLocale } from '@/i18n/resolveLocale';

describe('resolveLocale', () => {
  it('prefers the URL language', () => {
    expect(resolveLocale({ urlLang: 'uk', saved: 'en', browser: ['en-US'] })).toBe('uk');
  });

  it('uses the saved locale when the URL is missing or unsupported', () => {
    expect(resolveLocale({ saved: 'uk', browser: ['en-US'] })).toBe('uk');
    expect(resolveLocale({ urlLang: 'xx', saved: 'uk' })).toBe('uk');
  });

  it('uses the browser languages next, matching regional tags', () => {
    expect(resolveLocale({ browser: ['uk-UA', 'en'] })).toBe('uk');
    expect(resolveLocale({ browser: ['fr-FR', 'uk'] })).toBe('uk');
  });

  it('falls back to en for unsupported values', () => {
    expect(resolveLocale({ urlLang: 'de', saved: null, browser: ['fr', 'de-DE'] })).toBe('en');
  });

  it('returns en for empty input', () => {
    expect(resolveLocale({})).toBe('en');
  });
});
