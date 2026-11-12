import { createLocalContentRepository, type ContentSources } from '@/data/localContentRepository';
import { extractQuizBlocks, parseQuiz } from '@/data/quiz';

const quiz = '```quiz\n- question: Q?\n  options: ["a", "b"]\n  answer: 1\n```';

function md(title: string, body: string): string {
  return `---\ntitle: ${title}\nsummary: Summary of ${title}\n---\n\n${body}\n`;
}

const base = 'sections/01-python-basics';
const base2 = 'sections/02-mysql-basics';

export interface FixtureOptions {
  /** Markdown body of lesson 1.01 (default: a short text with a one-question quiz). */
  setupBody?: string;
  /** Adds the boss lesson 2.B to the MySQL section. */
  withBoss?: boolean;
}

/** In-memory content for tests: never reads the real content/ folder. */
export function makeFixtureSources({ setupBody, withBoss }: FixtureOptions = {}): ContentSources {
  const files: Record<string, string> = {
    [`${base}/en.md`]: md('Python Basics', 'Intro EN'),
    [`${base}/uk.md`]: md('Основи Python', 'Вступ UK'),
    [`${base}/lessons/01-setup/en.md`]: md('Setup', setupBody ?? `Setup body EN\n${quiz}`),
    [`${base}/lessons/01-setup/uk.md`]: md('Налаштування', 'Тіло уроку UK'),
    [`${base}/lessons/02-variables/en.md`]: md('Variables', 'Variables body EN'),
    [`${base2}/en.md`]: md('MySQL Basics', 'Intro MySQL'),
    [`${base2}/lessons/01-intro/en.md`]: md('Intro', 'MySQL intro body'),
    ...(withBoss ? { [`${base2}/lessons/99-boss/en.md`]: md('Schema boss', 'Boss body') } : {}),
  };
  const frontmatterOf = (text: string) => {
    const [, yaml = ''] = text.split('---\n');
    return Object.fromEntries(
      yaml
        .trim()
        .split('\n')
        .map((line) => {
          const index = line.indexOf(': ');
          return [line.slice(0, index), line.slice(index + 2)];
        }),
    );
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
  return {
    sectionMeta: {
      [`${base}/section.json`]: {
        id: 'python-basics',
        number: 1,
        biome: 'meadow',
        mapHeight: 1400,
      },
      [`${base2}/section.json`]: { id: 'mysql-basics', number: 2, biome: 'mines', mapHeight: 1200 },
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
