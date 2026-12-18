import { createLocalContentRepository, type ContentSources } from '@/data/localContentRepository';
import { extractQuizBlocks, parseQuiz } from '@/data/quiz';

const quiz = '```quiz\n- question: Q?\n  options: ["a", "b"]\n  answer: 1\n```';

function md(title: string, body: string, extra = ''): string {
  return `---\ntitle: ${title}\nsummary: Summary of ${title}\n${extra}---\n\n${body}\n`;
}

const base = 'courses/01-python-basics';
const base2 = 'courses/02-mysql-basics';
const base3 = 'courses/03-fastapi';

export interface FixtureOptions {
  /** Markdown body of lesson 1.01 (default: a short text with a one-question quiz). */
  setupBody?: string;
  /** Adds the boss lesson 2.B to the MySQL course. */
  withBoss?: boolean;
  /** Adds a third course, "FastAPI", that is planned (no lessons). */
  withPlanned?: boolean;
  /** MySQL Basics requires Python Basics, so it stays locked until that course is completed. */
  withRequires?: boolean;
}

/** In-memory content for tests: never reads the real content/ folder. */
export function makeFixtureSources({
  setupBody,
  withBoss,
  withPlanned,
  withRequires,
}: FixtureOptions = {}): ContentSources {
  const files: Record<string, string> = {
    [`${base}/en.md`]: md('Python Basics', 'Intro EN', 'groups:\n  start: Getting started\n'),
    [`${base}/uk.md`]: md('Основи Python', 'Вступ UK', 'groups:\n  start: Початок\n'),
    [`${base}/lessons/01-setup/en.md`]: md('Setup', setupBody ?? `Setup body EN\n${quiz}`),
    [`${base}/lessons/01-setup/uk.md`]: md('Налаштування', 'Тіло уроку UK'),
    [`${base}/lessons/02-variables/en.md`]: md('Variables', 'Variables body EN'),
    [`${base2}/en.md`]: md('MySQL Basics', 'Intro MySQL'),
    [`${base2}/lessons/01-intro/en.md`]: md('Intro', 'MySQL intro body'),
    ...(withBoss ? { [`${base2}/lessons/99-boss/en.md`]: md('Schema boss', 'Boss body') } : {}),
    ...(withPlanned ? { [`${base3}/en.md`]: md('FastAPI', 'Coming soon') } : {}),
  };
  const frontmatterOf = (text: string) => {
    const [, yaml = ''] = text.split('---\n');
    const data: Record<string, string | Record<string, string>> = {};
    let nested: Record<string, string> | null = null;
    for (const line of yaml.trimEnd().split('\n')) {
      const index = line.indexOf(':');
      const key = line.slice(0, index).trim();
      const value = line.slice(index + 1).trim();
      if (line.startsWith('  ') && nested) nested[key] = value;
      else if (value === '') data[key] = nested = {};
      else data[key] = value;
    }
    return data;
  };
  // Like the build step: lesson files get `quizSize`. The default fixture lessons pretend to have
  // 3 questions, so tests can save a "2 of 3" result for them. A custom `setupBody` is counted for real.
  const withQuizSize = (path: string, text: string) => {
    const data = frontmatterOf(text);
    if (!path.includes('/lessons/') || path.includes('-boss/')) return data;
    const [block] = extractQuizBlocks(text);
    return {
      ...data,
      quizSize: block && setupBody !== undefined ? parseQuiz(block.source).length : 3,
    };
  };
  const categories = [
    ['01-languages', 'languages', 'code', 'Programming languages'],
    ['02-frameworks', 'frameworks', 'layers', 'Frameworks and libraries'],
    ['03-databases', 'databases', 'database', 'Databases'],
  ] as const;
  return {
    categoryMeta: Object.fromEntries(
      categories.map(([dir, id, icon], i) => [
        `categories/${dir}/category.json`,
        { id, number: i + 1, icon },
      ]),
    ),
    categoryFrontmatter: Object.fromEntries(
      categories.map(([dir, , , title]) => [`categories/${dir}/en.md`, { title }]),
    ),
    courseMeta: {
      [`${base}/course.json`]: {
        id: 'python-basics',
        number: 1,
        biome: 'meadow',
        category: 'languages',
        mapHeight: 1400,
        world: { x: 400, y: 1100, r: 240 },
        groups: [{ id: 'start', lessons: ['setup', 'variables'] }],
      },
      [`${base2}/course.json`]: {
        id: 'mysql-basics',
        number: 2,
        biome: 'mines',
        category: 'databases',
        mapHeight: 1200,
        world: { x: 900, y: 800, r: 240 },
        ...(withRequires ? { requires: ['python-basics'] } : {}),
      },
      ...(withPlanned
        ? {
            [`${base3}/course.json`]: {
              id: 'fastapi',
              number: 3,
              biome: 'forge',
              category: 'frameworks',
              mapHeight: 1000,
              status: 'planned',
              requires: [['mysql-basics', 'python-basics']],
              world: { x: 1400, y: 1100, r: 220 },
            },
          }
        : {}),
    },
    lessonMeta: {
      [`${base}/lessons/01-setup/meta.json`]: {
        id: '1.01',
        slug: 'setup',
        order: 1,
        type: 'lesson',
        xp: 40,
        durationMin: 30,
      },
      [`${base}/lessons/02-variables/meta.json`]: {
        id: '1.02',
        slug: 'variables',
        order: 2,
        type: 'lesson',
        xp: 45,
        durationMin: 35,
        status: 'draft',
      },
      [`${base2}/lessons/01-intro/meta.json`]: {
        id: '2.01',
        slug: 'intro',
        order: 1,
        type: 'lesson',
        xp: 40,
        durationMin: 30,
      },
      ...(withBoss
        ? {
            [`${base2}/lessons/99-boss/meta.json`]: {
              id: '2.B',
              slug: 'boss',
              order: 99,
              type: 'boss' as const,
              xp: 200,
              durationMin: 60,
            },
          }
        : {}),
    },
    frontmatter: Object.fromEntries(
      Object.entries(files).map(([path, text]) => [path, withQuizSize(path, text)]),
    ),
    bodies: Object.fromEntries(
      Object.entries(files).map(([path, text]) => [path, () => Promise.resolve(text)]),
    ),
  };
}

export function makeFixtureRepository(options?: FixtureOptions) {
  return createLocalContentRepository(makeFixtureSources(options));
}
