import { describe, expect, it } from 'vitest';
import { folderOrder, parseContentPath } from './paths';

describe('parseContentPath', () => {
  it('parses all four kinds from glob-style keys', () => {
    expect(parseContentPath('/../content/sections/01-a/section.json')).toEqual({
      kind: 'sectionMeta',
      sectionDir: '01-a',
    });
    expect(parseContentPath('../../content/sections/01-a/uk.md')).toEqual({
      kind: 'sectionLocale',
      sectionDir: '01-a',
      locale: 'uk',
    });
    expect(parseContentPath('sections/01-a/lessons/02-b/meta.json')).toEqual({
      kind: 'lessonMeta',
      sectionDir: '01-a',
      lessonDir: '02-b',
    });
    expect(parseContentPath('sections/01-a/lessons/02-b/en.md')).toEqual({
      kind: 'lessonLocale',
      sectionDir: '01-a',
      lessonDir: '02-b',
      locale: 'en',
    });
  });

  it('parses absolute file-system paths', () => {
    expect(
      parseContentPath('/Users/me/Python roadmap/content/sections/02-x/lessons/99-boss/en.md'),
    ).toEqual({ kind: 'lessonLocale', sectionDir: '02-x', lessonDir: '99-boss', locale: 'en' });
  });

  it('strips query suffixes', () => {
    expect(parseContentPath('/content/sections/01-a/lessons/01-b/en.md?raw')).toMatchObject({
      kind: 'lessonLocale',
      locale: 'en',
    });
    expect(parseContentPath('/content/sections/01-a/en.md?frontmatter')).toMatchObject({
      kind: 'sectionLocale',
    });
  });

  it('returns null for unrelated paths', () => {
    expect(parseContentPath('src/main.tsx')).toBeNull();
    expect(parseContentPath('sections/01-a/notes.txt')).toBeNull();
    expect(parseContentPath('sections/01-a/lessons/01-b/image.png')).toBeNull();
    expect(parseContentPath('sections/01-a/lessons/01-b/extra/en.md')).toBeNull();
    expect(parseContentPath('sections/01-a/README.md')).toBeNull();
  });
});

describe('folderOrder', () => {
  it('reads the two-digit prefix', () => {
    expect(folderOrder('03-strings')).toBe(3);
    expect(folderOrder('99-boss-cli-todo')).toBe(99);
    expect(folderOrder('strings')).toBeNull();
    expect(folderOrder('3-strings')).toBeNull();
  });
});
