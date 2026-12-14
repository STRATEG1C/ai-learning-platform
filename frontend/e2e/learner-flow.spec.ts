import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { extractQuizBlocks, parseQuiz } from '../src/data/quiz.ts';

// The test learns the right answers from the lesson file. Options are shuffled in the app, so it
// clicks the option whose text matches instead of relying on a position.
const LESSON_FILE = fileURLToPath(
  new URL('../../content/courses/01-python-basics/lessons/06-strings/en.md', import.meta.url),
);
const [block] = extractQuizBlocks(readFileSync(LESSON_FILE, 'utf8'));
const QUESTIONS = parseQuiz(block?.source ?? '');

/** Plays the whole quiz. `wrong` is the number of questions to answer incorrectly (from the end). */
async function takeQuiz(page: Page, wrong = 0) {
  const quiz = page.getByRole('region', { name: 'Quiz' });
  for (const [index, question] of QUESTIONS.entries()) {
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

  // 2. Lesson 1.06, through the sidebar: the course, then the lesson in its table of contents.
  const sidebar = page.getByRole('complementary', { name: 'Courses' });
  await sidebar.getByRole('link', { name: /1\. Python Basics/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Python Basics' })).toBeVisible();
  await sidebar.getByRole('link', { name: /1\.06\s*Strings/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: /Strings/ })).toBeVisible();
  await expect(sidebar.getByRole('link', { name: /1\.06\s*Strings/ })).toHaveAttribute(
    'aria-current',
    'page',
  );

  // 3. Pass the quiz.
  await takeQuiz(page);

  // 4. Completed, with the full XP.
  await expect(page.getByText(/Lesson completed! \+55 XP/)).toBeVisible();
  const completion = page.getByRole('region', { name: 'Lesson completion' });
  await expect(completion).toContainText('Completed on');
  await expect(page.getByRole('link', { name: /^55 XP Lv 1/ })).toContainText('55 XP');

  // 5. Retry with one wrong answer: the result is replaced and the lesson is in progress again.
  await page.getByRole('button', { name: 'Try again' }).click();
  await takeQuiz(page, 1);
  await expect(page.getByText(/Your result was updated to/)).toBeVisible();
  await expect(completion).toContainText(`${QUESTIONS.length - 1} of ${QUESTIONS.length}`);
  await expect(completion).not.toContainText('Completed on');

  // 6. A reload keeps the progress.
  await page.reload();
  await expect(page.getByRole('region', { name: 'Lesson completion' })).toContainText(
    `${QUESTIONS.length - 1} of ${QUESTIONS.length}`,
  );

  // 7. On the course map, 1.06 is in progress. The "You are here" marker follows the spec (§4.6): it is
  // on the first lesson that is not completed, which is 1.01 here, not on 1.06.
  await page.goto('/en/python-basics');
  await expect(page.getByRole('link', { name: /Lesson 1\.06/ })).toHaveAccessibleName(
    /in progress/i,
  );
  await expect(page.getByRole('link', { name: /Lesson 1\.01/ })).toHaveAttribute(
    'aria-current',
    'step',
  );
  await expect(page.getByText('You are here')).toHaveCount(1);
});
