import { describe, expect, it } from 'vitest';
import { checkContent, type CheckResult } from './contentCheck';

const LOCALES = ['en', 'uk'];
const S = 'courses/01-basics';
const L = `${S}/lessons/01-setup`;
const B = `${S}/lessons/99-boss`;

const HEADINGS = [
  '🎯 Goal',
  '📖 Explanation',
  '🛠 Try it',
  '⚠️ Common mistakes',
  '❓ Quiz',
  '🧾 Recap',
];
const QUIZ =
  '```quiz\n- question: Q1\n  options: [a, b]\n  answer: 1\n- question: Q2\n  options: [a, b, c]\n  answer: 2\n```';

function lessonBody(extra = '', quiz: string | null = QUIZ): string {
  const parts = HEADINGS.map((h) => `## ${h}\n${h === '❓ Quiz' && quiz ? quiz : 'text'}`);
  return `${parts.join('\n\n')}\n\n${extra}`;
}

function md(body: string, fm = 'title: T\nsummary: S'): string {
  return `---\n${fm}\n---\n\n${body}\n`;
}

const json = (value: unknown) => JSON.stringify(value);
const courseJson = {
  id: 'basics',
  number: 1,
  biome: 'meadow',
  category: 'languages',
  mapHeight: 1000,
  world: { x: 500, y: 500, r: 200 },
};
const lessonJson = {
  id: '1.01',
  slug: 'setup',
  order: 1,
  type: 'lesson',
  xp: 40,
  durationMin: 30,
};
const bossJson = {
  ...lessonJson,
  id: '1.B',
  slug: 'boss',
  order: 99,
  type: 'boss',
  xp: 200,
};

/** A valid catalog with one course, a lesson and a boss. Each test overrides one thing. */
function makeCatalog(overrides: Record<string, string | null> = {}): Map<string, string> {
  const files: Record<string, string> = {
    ['categories/01-languages/category.json']: json({ id: 'languages', number: 1, icon: 'code' }),
    ['categories/01-languages/en.md']: '---\ntitle: Programming languages\n---\n',
    [`${S}/course.json`]: json(courseJson),
    [`${S}/en.md`]: md('Intro'),
    [`${L}/meta.json`]: json(lessonJson),
    [`${L}/en.md`]: md(lessonBody()),
    [`${B}/meta.json`]: json(bossJson),
    [`${B}/en.md`]: md(
      '## 🎯 Goal\n## 📖 Explanation\n## 🛠 Try it\n## ⚠️ Common mistakes\n## 🧾 Recap',
    ),
  };
  for (const [path, text] of Object.entries(overrides)) {
    if (text === null) delete files[path];
    else files[path] = text;
  }
  return new Map(Object.entries(files));
}

const run = (overrides?: Record<string, string | null>): CheckResult =>
  checkContent(makeCatalog(overrides), LOCALES);
const messages = (issues: CheckResult['errors']) => issues.map((i) => `${i.path}: ${i.message}`);

describe('checkContent: valid content', () => {
  it('has no errors or warnings', () => {
    const result = run();
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
  });
});

describe('checkContent: errors', () => {
  it('reports a schema failure in course.json and meta.json', () => {
    expect(run({ [`${S}/course.json`]: json({ ...courseJson, biome: 'x' }) }).errors[0]?.path).toBe(
      `${S}/course.json`,
    );
    expect(
      run({ [`${L}/meta.json`]: json({ ...lessonJson, durationMin: 1 }) }).errors[0]?.path,
    ).toBe(`${L}/meta.json`);
    expect(run({ [`${L}/meta.json`]: '{ nope' }).errors[0]?.message).toMatch(/Invalid JSON/);
  });

  it('reports a missing en.md for courses and lessons', () => {
    expect(run({ [`${S}/en.md`]: null }).errors).toContainEqual(
      expect.objectContaining({ path: `${S}/en.md`, message: expect.stringContaining('en.md') }),
    );
    expect(run({ [`${L}/en.md`]: null }).errors).toContainEqual(
      expect.objectContaining({ path: `${L}/en.md` }),
    );
  });

  it('reports missing frontmatter fields and invalid frontmatter in any locale', () => {
    expect(run({ [`${L}/en.md`]: md(lessonBody(), 'title: Only') }).errors[0]?.message).toMatch(
      /summary/,
    );
    const uk = run({ [`${L}/uk.md`]: md(lessonBody(), 'title: Only') });
    expect(uk.errors[0]).toMatchObject({ path: `${L}/uk.md` });
    expect(run({ [`${L}/uk.md`]: 'no frontmatter' }).errors[0]?.path).toBe(`${L}/uk.md`);
  });

  it('reports duplicate course ids and numbers', () => {
    const files = makeCatalog();
    const T = 'courses/02-other';
    files.set(`${T}/course.json`, json({ ...courseJson, number: 2 }));
    files.set(`${T}/en.md`, md('x'));
    const result = checkContent(files, LOCALES);
    expect(messages(result.errors).join('\n')).toMatch(/Duplicate course id "basics"/);

    const files2 = makeCatalog();
    files2.set(`${T}/course.json`, json({ ...courseJson, id: 'other' }));
    files2.set(`${T}/en.md`, md('x'));
    const dupNumber = checkContent(files2, LOCALES);
    expect(messages(dupNumber.errors).join('\n')).toMatch(/Duplicate course number 1/);
    expect(messages(dupNumber.errors).join('\n')).toMatch(/does not match number/);
  });

  it('reports duplicate lesson ids and slugs', () => {
    const files = makeCatalog();
    const M = `${S}/lessons/02-more`;
    files.set(`${M}/meta.json`, json({ ...lessonJson, order: 2 }));
    files.set(`${M}/en.md`, md(lessonBody()));
    const text = messages(checkContent(files, LOCALES).errors).join('\n');
    expect(text).toMatch(/Duplicate slug "setup"/);
    expect(text).toMatch(/Duplicate lesson id "1.01"/);
    expect(text).toMatch(/should be "1.02"/);
  });

  it('reports a folder prefix that does not match number or order', () => {
    const files = makeCatalog();
    const moved = new Map<string, string>();
    for (const [path, text] of files) moved.set(path.replace('01-basics', '05-basics'), text);
    expect(messages(checkContent(moved, LOCALES).errors).join('\n')).toMatch(
      /Folder prefix 5 does not match number 1/,
    );

    const lessons = new Map<string, string>();
    for (const [path, text] of files) lessons.set(path.replace('01-setup', '04-setup'), text);
    expect(messages(checkContent(lessons, LOCALES).errors).join('\n')).toMatch(
      /Folder prefix 4 does not match order 1/,
    );
  });

  it('reports a lesson id that does not match the course number and order', () => {
    expect(
      run({ [`${L}/meta.json`]: json({ ...lessonJson, id: '2.01' }) }).errors[0]?.message,
    ).toMatch(/should be "1.01"/);
    expect(
      run({ [`${B}/meta.json`]: json({ ...bossJson, id: '1.99' }) }).errors[0]?.message,
    ).toMatch(/should be "1.B"/);
  });

  it('reports boss/order 99 mismatches in both directions', () => {
    const asLesson = run({ [`${B}/meta.json`]: json({ ...bossJson, type: 'lesson', xp: 50 }) });
    expect(messages(asLesson.errors).join('\n')).toMatch(/boss" and order 99/);
    const bossNot99 = run({
      [`${L}/meta.json`]: json({ ...lessonJson, type: 'boss', xp: 200, id: '1.B' }),
    });
    expect(messages(bossNot99.errors).join('\n')).toMatch(/boss" and order 99/);
  });

  it('reports more than one boss in a course', () => {
    const files = makeCatalog();
    const X = `${S}/lessons/98-boss-two`;
    files.set(`${X}/meta.json`, json({ ...bossJson, slug: 'boss-two', order: 98 }));
    files.set(`${X}/en.md`, md('## 🎯 Goal'));
    expect(messages(checkContent(files, LOCALES).errors).join('\n')).toMatch(/More than one boss/);
  });

  it('reports an optional boss', () => {
    const result = run({ [`${B}/meta.json`]: json({ ...bossJson, optional: true }) });
    expect(messages(result.errors)).toEqual([`${B}/meta.json: A boss cannot be optional`]);
  });

  it('accepts an optional lesson', () => {
    expect(run({ [`${L}/meta.json`]: json({ ...lessonJson, optional: true }) }).errors).toEqual([]);
  });

  it('reports an invalid quiz with its line number', () => {
    const bad = lessonBody('', '```quiz\n- question: Q\n  options: [a, b]\n  answer: 7\n```');
    const result = run({ [`${L}/en.md`]: md(bad) });
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]).toMatchObject({ path: `${L}/en.md` });
    expect(result.errors[0]?.line).toBeGreaterThan(5);
    expect(result.errors[0]?.message).toMatch(/answer/);
  });

  it('reports an invalid lesson block with its line number', () => {
    const bad = lessonBody('\n```facts\n- value: 1\n  label: only one\n```\n');
    const result = run({ [`${L}/en.md`]: md(bad) });
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.message).toMatch(/Invalid facts block/);
    expect(result.errors[0]?.line).toBeGreaterThan(3);
  });

  it('accepts valid lesson blocks', () => {
    const good = lessonBody('\n```scene\nbiome: prairie\ncaption: C\n```\n');
    expect(run({ [`${L}/en.md`]: md(good) }).errors).toEqual([]);
  });

  it('reports quiz YAML errors and more than one quiz block', () => {
    const yamlBad = lessonBody('', '```quiz\n- question: [oops\n```');
    expect(run({ [`${L}/en.md`]: md(yamlBad) }).errors[0]?.message).toMatch(/Invalid quiz/);
    const twoBlocks = lessonBody(QUIZ);
    expect(run({ [`${L}/en.md`]: md(twoBlocks) }).errors[0]?.message).toMatch(/More than one quiz/);
  });

  it('reports a regular lesson without a quiz block', () => {
    const noQuiz = lessonBody('', null);
    const result = run({ [`${L}/en.md`]: md(noQuiz) });
    expect(result.errors).toEqual([
      expect.objectContaining({
        path: `${L}/en.md`,
        message: 'A regular lesson needs a quiz block',
      }),
    ]);
    // Translations need the quiz too, or the lesson could not be completed in that language.
    const translated = run({ [`${L}/uk.md`]: md(lessonBody('', null)) });
    expect(translated.errors).toEqual([
      expect.objectContaining({
        path: `${L}/uk.md`,
        message: 'A regular lesson needs a quiz block',
      }),
    ]);
  });

  it('reports a boss level with a quiz block', () => {
    const result = run({ [`${B}/en.md`]: md(`## 🎯 Goal\n${QUIZ}`) });
    expect(result.errors).toEqual([
      expect.objectContaining({
        path: `${B}/en.md`,
        message: 'A boss level must not have a quiz block',
      }),
    ]);
    expect(result.errors[0]?.line).toBeGreaterThan(1);
  });

  it('reports a locale file with an unsupported locale code', () => {
    const result = run({ [`${L}/de.md`]: md(lessonBody()) });
    expect(result.errors[0]).toMatchObject({ path: `${L}/de.md` });
    expect(result.errors[0]?.message).toMatch(/Unsupported locale "de"/);
  });

  it('reports translated quizzes with a different question count or different answers', () => {
    const oneQuestion = lessonBody(
      '',
      '```quiz\n- question: Q\n  options: [a, b]\n  answer: 1\n```',
    );
    const count = run({ [`${L}/uk.md`]: md(oneQuestion) });
    expect(count.errors).toHaveLength(1);
    expect(count.errors[0]).toMatchObject({ path: `${L}/uk.md` });
    expect(count.errors[0]?.message).toMatch(/1 questions, English has 2/);

    const otherAnswer = lessonBody(
      '',
      '```quiz\n- question: Q1\n  options: [a, b]\n  answer: 0\n- question: Q2\n  options: [a, b, c]\n  answer: 2\n```',
    );
    const answers = run({ [`${L}/uk.md`]: md(otherAnswer) });
    expect(answers.errors).toHaveLength(1);
    expect(answers.errors[0]?.message).toMatch(
      /Quiz question 1: answer 0 differs from English \(1\)/,
    );
  });

  it('accepts a translated quiz with the same answers', () => {
    expect(run({ [`${L}/uk.md`]: md(lessonBody()) }).errors).toEqual([]);
  });
});

describe('checkContent: warnings', () => {
  it('warns when every quiz answer is at the same position', () => {
    const same = lessonBody(
      '',
      '```quiz\n- question: Q1\n  options: [a, b]\n  answer: 1\n- question: Q2\n  options: [a, b, c]\n  answer: 1\n```',
    );
    const result = run({ [`${L}/en.md`]: md(same) });
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([
      expect.objectContaining({
        path: `${L}/en.md`,
        message: 'Quiz answers are all at position 1; vary them',
      }),
    ]);
  });

  it('does not warn for a single question or for varied answers', () => {
    const single = lessonBody('', '```quiz\n- question: Q\n  options: [a, b]\n  answer: 1\n```');
    expect(run({ [`${L}/en.md`]: md(single) }).warnings).toEqual([]);
    expect(run().warnings).toEqual([]);
  });

  it('warns about missing template headings (English only)', () => {
    const body = lessonBody().replace('## 🧾 Recap', '## Recap');
    const result = run({ [`${L}/en.md`]: md(body) });
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([
      expect.objectContaining({ path: `${L}/en.md`, message: expect.stringContaining('🧾 Recap') }),
    ]);
    // A translation with different headings does not warn.
    expect(run({ [`${L}/uk.md`]: md('## Мета') }).warnings).toEqual([]);
  });

  it('does not require a Quiz heading for bosses', () => {
    expect(run().warnings).toEqual([]);
  });

  it('warns about unknown directives, but not inside code', () => {
    const result = run({
      [`${L}/en.md`]: md(lessonBody(':::danger\nx\n:::\n\n```text\n:::fake\n```')),
    });
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]?.message).toBe('Unknown directive ":::danger"');
    expect(result.warnings[0]?.line).toBeGreaterThan(1);
  });

  it('warns about code blocks without a language', () => {
    const result = run({ [`${L}/en.md`]: md(lessonBody('```\nplain\n```')) });
    expect(result.warnings).toEqual([
      expect.objectContaining({ message: 'Code block without a language' }),
    ]);
  });

  it('warns about a course with no lessons', () => {
    const files = new Map([
      [`${S}/course.json`, json(courseJson)],
      [`${S}/en.md`, md('Intro')],
    ]);
    expect(checkContent(files, LOCALES).warnings).toEqual([
      expect.objectContaining({ path: `${S}/course.json`, message: 'Course has no lessons' }),
    ]);
  });

  it('warns about unrecognized files but ignores .gitkeep and README.md', () => {
    const result = run({
      [`${S}/notes.txt`]: 'x',
      [`${L}/image.png`]: 'x',
      [`${S}/.gitkeep`]: '',
      [`${S}/README.md`]: '# Readme',
    });
    expect(result.errors).toEqual([]);
    expect(result.warnings.map((w) => w.path).sort()).toEqual([`${L}/image.png`, `${S}/notes.txt`]);
  });
});

describe('checkContent: coverage and drafts', () => {
  it('counts course and lesson files per locale', () => {
    const result = run({ [`${L}/uk.md`]: md(lessonBody()), [`${S}/uk.md`]: md('x') });
    expect(result.coverage).toEqual({ en: { files: 3, total: 3 }, uk: { files: 2, total: 3 } });
  });

  it('lists draft lessons', () => {
    const result = run({ [`${L}/meta.json`]: json({ ...lessonJson, status: 'draft' }) });
    expect(result.drafts).toEqual(['1.01']);
    expect(run().drafts).toEqual([]);
  });
});

describe('checkContent: groups', () => {
  const withGroups = (groups: unknown, fm = 'title: T\nsummary: S\ngroups:\n  start: Start') =>
    run({
      [`${S}/course.json`]: json({ ...courseJson, groups }),
      [`${S}/en.md`]: md('Intro', fm),
    });

  it('accepts every regular lesson in one titled group, with the boss outside', () => {
    expect(withGroups([{ id: 'start', lessons: ['setup'] }]).errors).toEqual([]);
  });

  it('reports a lesson in no group, an unknown lesson and the boss in a group', () => {
    expect(messages(withGroups([{ id: 'start', lessons: ['nope', 'boss'] }]).errors)).toEqual([
      `${S}/course.json: Group "start" lists unknown lesson "nope"`,
      `${S}/course.json: Group "start" lists the boss "boss" (it always comes last)`,
      `${S}/course.json: Lesson "setup" is not in any group`,
    ]);
  });

  it('reports a lesson in two groups and a duplicate group id', () => {
    const fm = 'title: T\nsummary: S\ngroups:\n  start: Start\n  more: More';
    const groups = [
      { id: 'start', lessons: ['setup'] },
      { id: 'more', lessons: ['setup'] },
      { id: 'more', lessons: ['setup'] },
    ];
    expect(messages(withGroups(groups, fm).errors)).toEqual(
      expect.arrayContaining([
        `${S}/course.json: Lesson "setup" is in groups "start" and "more"`,
        `${S}/course.json: Duplicate group id "more"`,
      ]),
    );
  });

  it('reports a missing English title and a title for an unknown group', () => {
    const fm = 'title: T\nsummary: S\ngroups:\n  other: Other';
    expect(messages(withGroups([{ id: 'start', lessons: ['setup'] }], fm).errors)).toEqual([
      `${S}/en.md: Missing title for group "start" in frontmatter "groups"`,
      `${S}/en.md: Title for unknown group "other"`,
    ]);
  });

  it('reports group titles when course.json has no groups', () => {
    const result = run({ [`${S}/en.md`]: md('Intro', 'title: T\nsummary: S\ngroups:\n  a: A') });
    expect(messages(result.errors)).toEqual([
      `${S}/en.md: Group titles without groups in course.json`,
    ]);
  });
});

describe('checkContent: planned courses', () => {
  const planned = { ...courseJson, status: 'planned' };

  it('accepts a planned course without lessons and does not warn', () => {
    const result = run({
      [`${S}/course.json`]: json(planned),
      [`${L}/meta.json`]: null,
      [`${L}/en.md`]: null,
      [`${B}/meta.json`]: null,
      [`${B}/en.md`]: null,
    });
    expect(result.errors).toEqual([]);
    expect(result.warnings).toEqual([]);
  });

  it('reports a planned course that has lessons', () => {
    expect(messages(run({ [`${S}/course.json`]: json(planned) }).errors)).toEqual([
      `${S}/course.json: A planned course must not have lessons`,
    ]);
  });
});

describe('checkContent: course requirements', () => {
  const S2 = 'courses/02-next';
  const next = { ...courseJson, id: 'next', number: 2, status: 'planned' };
  type Requires = (string | string[])[];
  const run2 = (basicsRequires: Requires, nextRequires: Requires) =>
    run({
      [`${S}/course.json`]: json({ ...courseJson, requires: basicsRequires }),
      [`${S2}/course.json`]: json({ ...next, requires: nextRequires }),
      [`${S2}/en.md`]: md('Soon'),
    });

  it('accepts a course that requires an earlier or a later one', () => {
    expect(run2([], ['basics']).errors).toEqual([]);
    expect(run2(['next'], []).errors).toEqual([]);
  });

  it('reports repeated requirements and a course that requires itself', () => {
    expect(messages(run2([], ['basics', ['basics', 'next']]).errors)).toEqual([
      `${S2}/course.json: Requires the same course twice`,
      `${S2}/course.json: Requirements form a cycle: next → next`,
    ]);
  });

  it('reports requirements that form a cycle, and unknown ones inside a choice', () => {
    expect(messages(run2(['next'], [['basics', 'nope']]).errors)).toEqual([
      `${S}/course.json: Requirements form a cycle: basics → next → basics`,
      `${S2}/course.json: Requires unknown course "nope"`,
      `${S2}/course.json: Requirements form a cycle: next → basics → next`,
    ]);
  });
});

describe('checkContent: categories', () => {
  const C = 'categories/01-languages';

  it('reports a course in an unknown category', () => {
    const result = run({ [`${S}/course.json`]: json({ ...courseJson, category: 'misc' }) });
    expect(messages(result.errors)).toEqual([`${S}/course.json: Unknown category "misc"`]);
    expect(messages(result.warnings)).toEqual([`${C}/category.json: Category has no courses`]);
  });

  it('reports a category without an English file, a bad title or a wrong number', () => {
    expect(messages(run({ [`${C}/en.md`]: null }).errors)).toEqual([
      `${C}/en.md: Missing required en.md`,
    ]);
    expect(run({ [`${C}/uk.md`]: '---\ntitle: ""\n---\n' }).errors[0]?.path).toBe(`${C}/uk.md`);
    const wrongNumber = json({ id: 'languages', number: 2, icon: 'code' });
    expect(messages(run({ [`${C}/category.json`]: wrongNumber }).errors)).toEqual([
      `${C}/category.json: Folder prefix 1 does not match number 2`,
    ]);
  });
});

describe('checkContent: lesson links', () => {
  const withLink = (href: string) => ({
    [`${L}/en.md`]: md(lessonBody(`See [the boss](${href}).`)),
  });

  it('accepts links to lessons of the same course and of another course', () => {
    expect(run(withLink('boss')).errors).toEqual([]);
    expect(run(withLink('boss#step-1')).errors).toEqual([]);
    expect(run(withLink('../basics/setup')).errors).toEqual([]);
    expect(run(withLink('https://go.dev/doc')).errors).toEqual([]);
  });

  it('reports links to unknown lessons and unsupported forms', () => {
    expect(messages(run(withLink('nope')).errors)).toEqual([
      `${L}/en.md: Link to unknown lesson "nope"`,
    ]);
    expect(messages(run(withLink('../other/setup')).errors)).toEqual([
      `${L}/en.md: Link to unknown lesson "../other/setup"`,
    ]);
    expect(messages(run(withLink('/en/basics/setup')).errors)).toEqual([
      `${L}/en.md: Unsupported link "/en/basics/setup" (use "slug" or "../course-id/slug")`,
    ]);
  });

  it('ignores links inside code', () => {
    const body = lessonBody('`[x](nope)`\n\n```go\n// [x](nope)\n```');
    expect(run({ [`${L}/en.md`]: md(body) }).errors).toEqual([]);
  });

  it('rejects lesson links in course files', () => {
    expect(messages(run({ [`${S}/en.md`]: md('See [setup](setup).') }).errors)).toEqual([
      `${S}/en.md: Links to lessons work only in lesson files: "setup"`,
    ]);
  });
});
