import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { extractQuizBlocks, parseQuiz } from '../src/data/quiz.ts';
import { PROGRESS_KEY, progressJson } from './helpers';

// The test learns the right answers from the lesson file. Questions and options are shuffled in
// the app, so it finds the question by its text and clicks the option whose text matches.
const LESSON_FILE = fileURLToPath(
  new URL('../../content/courses/01-python-basics/lessons/06-strings/en.md', import.meta.url),
);
const [block] = extractQuizBlocks(readFileSync(LESSON_FILE, 'utf8'));
const QUESTIONS = parseQuiz(block?.source ?? '');

/** Question text as shown on the page: inline code and emphasis marks removed. */
const plain = (markdown: string) => markdown.replace(/[`*]/g, '').trim();

/** Plays the whole quiz. `wrong` is the number of questions to answer incorrectly (the last ones asked). */
async function takeQuiz(page: Page, wrong = 0) {
  const quiz = page.getByRole('region', { name: 'Quiz' });
  for (let index = 0; index < QUESTIONS.length; index += 1) {
    const shown = plain(await quiz.locator('legend').innerText());
    const question = QUESTIONS.find((q) => plain(q.question) === shown);
    if (!question) throw new Error(`Question not found in the lesson: ${shown}`);
    const right = question.options[question.answer] ?? '';
    const other = question.options.find((_, i) => i !== question.answer) ?? '';
    const missIt = index >= QUESTIONS.length - wrong;
    // Exact text, because an option can be a prefix of another one.
    const text = missIt ? other : right;
    await quiz.getByRole('radio', { name: text, exact: true }).check();
    await quiz.getByRole('button', { name: 'Check' }).click();
    const last = index === QUESTIONS.length - 1;
    await quiz.getByRole('button', { name: last ? 'See results' : 'Next' }).click();
  }
}

test('a learner opens a lesson, passes its quiz and keeps the progress', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });

  // 1. A new learner is invited to start.
  await page.goto('/en');
  await expect(page.getByRole('link', { name: 'Start the journey' })).toBeVisible();

  // 2. In the course, every lesson after the first waits for the one before it.
  const sidebar = page.getByRole('complementary', { name: 'Courses' });
  await sidebar.getByRole('link', { name: /^Python Basics/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Python Basics' })).toBeVisible();
  await expect(sidebar.getByRole('link', { name: /^Installing Python/ })).toBeVisible();
  await expect(sidebar.getByRole('link', { name: /^Virtual environments and pip/ })).toHaveCount(0);

  // 3. With 1.01–1.05 completed, lesson 1.06 opens from the table of contents.
  const done = { correct: 5, total: 5 };
  const quiz = Object.fromEntries(['1.01', '1.02', '1.03', '1.04', '1.05'].map((id) => [id, done]));
  await page.evaluate(([key, value]) => window.localStorage.setItem(key, value), [
    PROGRESS_KEY,
    progressJson({ quiz }),
  ] as const);
  await page.reload();
  await sidebar.getByRole('link', { name: /^Strings/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Strings/ })).toBeVisible();
  await expect(sidebar.getByRole('link', { name: /^Strings/ })).toHaveAttribute(
    'aria-current',
    'page',
  );

  // 4. Pass the quiz.
  const xpChip = page.getByRole('link', { name: /^\d+ XP Lv/ });
  const xpBefore = parseInt((await xpChip.textContent()) ?? '', 10);
  await takeQuiz(page);

  // 5. Completed, with the full XP.
  await expect(page.getByText(/Lesson completed! \+55 XP/)).toBeVisible();
  const completion = page.getByRole('region', { name: 'Lesson completion' });
  await expect(completion).toContainText('Completed on');
  await expect(xpChip).toContainText(`${xpBefore + 55} XP`);

  // 6. Retry with one wrong answer: the result is replaced and the lesson is in progress again.
  await page.getByRole('button', { name: 'Try again' }).click();
  await takeQuiz(page, 1);
  await expect(page.getByText(/Your result was updated to/)).toBeVisible();
  await expect(completion).toContainText(`${QUESTIONS.length - 1} of ${QUESTIONS.length}`);
  await expect(completion).not.toContainText('Completed on');

  // 7. A reload keeps the progress.
  await page.reload();
  await expect(page.getByRole('region', { name: 'Lesson completion' })).toContainText(
    `${QUESTIONS.length - 1} of ${QUESTIONS.length}`,
  );

  // 8. On the course map, 1.06 is in progress. Any result opens the next lesson, so the "You are
  // here" marker moves on to 1.07, the first lesson without a result (spec §4.6), and 1.08 is locked.
  await page.goto('/en/python-basics');
  await expect(page.getByRole('link', { name: /Lesson 1\.06/ })).toHaveAccessibleName(
    /in progress/i,
  );
  await expect(page.getByRole('link', { name: /Lesson 1\.07/ })).toHaveAttribute(
    'aria-current',
    'step',
  );
  await expect(page.getByRole('img', { name: /Lesson 1\.08.*Locked/ })).toBeVisible();
  await expect(page.getByText('You are here')).toHaveCount(1);
});
