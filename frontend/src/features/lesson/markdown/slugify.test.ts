import { describe, expect, it } from 'vitest';
import { createSlugger, slugifyText } from './slugify';

describe('slugifyText', () => {
  it('removes emoji and punctuation', () => {
    expect(slugifyText('🎯 Goal')).toBe('goal');
    expect(slugifyText('⚠️ Common mistakes')).toBe('common-mistakes');
    expect(slugifyText('f-strings & format()')).toBe('f-strings-format');
  });

  it('keeps Unicode letters and digits', () => {
    expect(slugifyText('📖 Пояснення')).toBe('пояснення');
    expect(slugifyText('Крок 2: Змінні')).toBe('крок-2-змінні');
  });

  it('falls back to "section" for text with no letters', () => {
    expect(slugifyText('')).toBe('section');
    expect(slugifyText('🎯 !!!')).toBe('section');
  });
});

describe('createSlugger', () => {
  it('numbers duplicates', () => {
    const slug = createSlugger();
    expect([slug('Goal'), slug('🎯 Goal'), slug('Goal')]).toEqual(['goal', 'goal-2', 'goal-3']);
  });

  it('does not reuse a slug that already exists with a number', () => {
    const slug = createSlugger();
    expect([slug('Goal 2'), slug('Goal'), slug('Goal')]).toEqual(['goal-2', 'goal', 'goal-3']);
  });

  it('starts fresh for every slugger', () => {
    expect(createSlugger()('Goal')).toBe('goal');
    expect(createSlugger()('Goal')).toBe('goal');
  });
});
