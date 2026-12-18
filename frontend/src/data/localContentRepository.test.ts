import { describe, expect, it, vi } from 'vitest';
import { makeFixtureSources } from '@/test/fixtureContent';
import { ContentNotFoundError, ContentValidationError } from './contentRepository';
import { createLocalContentRepository } from './localContentRepository';

describe('createLocalContentRepository', () => {
  it('orders courses by number and lessons by order', async () => {
    const sources = makeFixtureSources();
    // Insert in reverse order to prove that sorting does not depend on object order.
    const reversed = {
      ...sources,
      courseMeta: Object.fromEntries(Object.entries(sources.courseMeta).reverse()),
      lessonMeta: Object.fromEntries(Object.entries(sources.lessonMeta).reverse()),
    };
    const catalog = await createLocalContentRepository(reversed).getCatalog('en');
    expect(catalog.courses.map((s) => s.id)).toEqual(['python-basics', 'mysql-basics']);
    expect(catalog.courses[0]?.lessonIds).toEqual(['1.01', '1.02']);
    expect(catalog.lessons.map((l) => l.id)).toEqual(['1.01', '1.02', '2.01']);
  });

  it('falls back to English per file and sets isFallback', async () => {
    const catalog = await createLocalContentRepository(makeFixtureSources()).getCatalog('uk');
    const [setup, variables] = catalog.lessons;
    expect(setup).toMatchObject({ title: 'Налаштування', isFallback: false });
    expect(variables).toMatchObject({ title: 'Variables', isFallback: true });
    expect(catalog.courses[0]).toMatchObject({ title: 'Основи Python', isFallback: false });
    expect(catalog.courses[1]).toMatchObject({ title: 'MySQL Basics', isFallback: true });
  });

  it('never marks English as fallback', async () => {
    const catalog = await createLocalContentRepository(makeFixtureSources()).getCatalog('en');
    expect(catalog.lessons.every((l) => !l.isFallback)).toBe(true);
  });

  it('takes quizSize from the English file, also for a translated lesson', async () => {
    const repository = createLocalContentRepository(makeFixtureSources());
    const uk = await repository.getCatalog('uk');
    const en = await repository.getCatalog('en');
    expect(uk.lessons.map((l) => l.quizSize)).toEqual(en.lessons.map((l) => l.quizSize));
    expect(en.lessons[0]?.quizSize).toBeGreaterThan(0);
  });

  it('gives a boss level quizSize 0', async () => {
    const catalog = await createLocalContentRepository(
      makeFixtureSources({ withBoss: true }),
    ).getCatalog('en');
    expect(catalog.lessons.find((l) => l.type === 'boss')?.quizSize).toBe(0);
  });

  it('defaults status to ready and keeps draft', async () => {
    const catalog = await createLocalContentRepository(makeFixtureSources()).getCatalog('en');
    expect(catalog.lessons.map((l) => l.status)).toEqual(['ready', 'draft', 'ready']);
  });

  it('returns lesson bodies without frontmatter, in the right language', async () => {
    const repository = createLocalContentRepository(makeFixtureSources());
    const uk = await repository.getLesson('python-basics', 'setup', 'uk');
    expect(uk.body).toBe('Тіло уроку UK\n');
    expect(uk.isFallback).toBe(false);
    const fallback = await repository.getLesson('python-basics', 'variables', 'uk');
    expect(fallback).toMatchObject({ isFallback: true, title: 'Variables' });
    expect(fallback.body).toBe('Variables body EN\n');
    const intro = await repository.getCourseIntro('mysql-basics', 'uk');
    expect(intro).toEqual({ body: 'Intro MySQL\n', isFallback: true });
  });

  it('ignores files of unsupported locales', async () => {
    const sources = makeFixtureSources();
    const path = 'courses/01-python-basics/lessons/02-variables/de.md';
    sources.frontmatter[path] = { title: 'Variablen', summary: 'Zusammenfassung' };
    sources.bodies[path] = () => Promise.resolve('---\ntitle: x\n---\nDE');
    const repository = createLocalContentRepository(sources);
    const coverage = await repository.getCoverage();
    expect(Object.keys(coverage)).toEqual(['en', 'uk']);
    expect(coverage.uk).toBe(40);
  });

  it('throws ContentNotFoundError for unknown courses and lessons', async () => {
    const repository = createLocalContentRepository(makeFixtureSources());
    await expect(repository.getCourseIntro('nope', 'en')).rejects.toBeInstanceOf(
      ContentNotFoundError,
    );
    await expect(repository.getLesson('python-basics', 'nope', 'en')).rejects.toBeInstanceOf(
      ContentNotFoundError,
    );
    await expect(repository.getLesson('nope', 'setup', 'en')).rejects.toBeInstanceOf(
      ContentNotFoundError,
    );
  });

  it('throws ContentValidationError with the file path', async () => {
    const sources = makeFixtureSources();
    const path = 'courses/01-python-basics/lessons/01-setup/meta.json';
    sources.lessonMeta[path] = {
      id: '1.01',
      slug: 'setup',
      order: 1,
      type: 'lesson',
      xp: 1,
      durationMin: 30,
    };
    const error: unknown = await createLocalContentRepository(sources)
      .getCatalog('en')
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ContentValidationError);
    expect((error as ContentValidationError).path).toBe(path);
    expect((error as ContentValidationError).message).toContain(path);
  });

  it('reports an invalid frontmatter file by path', async () => {
    const sources = makeFixtureSources();
    const path = 'courses/01-python-basics/en.md';
    sources.frontmatter[path] = { title: 'No summary' };
    await expect(createLocalContentRepository(sources).getCatalog('en')).rejects.toMatchObject({
      path,
    });
  });

  it('reports a missing English file', async () => {
    const sources = makeFixtureSources();
    delete sources.frontmatter['courses/01-python-basics/lessons/02-variables/en.md'];
    await expect(createLocalContentRepository(sources).getCatalog('en')).rejects.toBeInstanceOf(
      ContentValidationError,
    );
  });

  it('validates once: later calls reuse the validated data', async () => {
    const sources = makeFixtureSources();
    const repository = createLocalContentRepository(sources);
    await repository.getCatalog('en');
    // Breaking the source afterwards has no effect, because the data is cached.
    sources.lessonMeta['courses/01-python-basics/lessons/01-setup/meta.json'] = {};
    await expect(repository.getCatalog('uk')).resolves.toBeDefined();
  });

  it('only loads a body when it is asked for', async () => {
    const sources = makeFixtureSources();
    const loader = vi.fn(() => Promise.resolve('---\ntitle: x\nsummary: y\n---\nBody'));
    sources.bodies['courses/01-python-basics/lessons/01-setup/en.md'] = loader;
    const repository = createLocalContentRepository(sources);
    await repository.getCatalog('en');
    expect(loader).not.toHaveBeenCalled();
    await repository.getLesson('python-basics', 'setup', 'en');
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('calculates coverage, rounded down, with English at 100', async () => {
    const coverage = await createLocalContentRepository(makeFixtureSources()).getCoverage();
    // 5 English files; uk has 2 of them: 2 / 5 = 40%.
    expect(coverage).toEqual({ en: 100, uk: 40 });
  });
});
