import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useProgressStore } from '@/features/progress/progressStore';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';

// Lesson 1.01 is worth 40 XP and gets a quiz with three questions. The boss 2.B is worth 200 XP.
const QUIZ = ['Q1', 'Q2', 'Q3']
  .map((q) => `- question: ${q}\n  options: ["right", "wrong"]\n  answer: 0`)
  .join('\n');
const SETUP_BODY = `Setup body EN\n\n\`\`\`quiz\n${QUIZ}\n\`\`\``;
const repository = () => makeFixtureRepository({ setupBody: SETUP_BODY, withBoss: true });
const SETUP = '/en/python-basics/setup';

type User = ReturnType<typeof userEvent.setup>;

/** Plays the quiz: `true` picks the right option, `false` the wrong one. */
async function takeQuiz(user: User, answers: boolean[]) {
  for (const [index, isRight] of answers.entries()) {
    await user.click(screen.getByRole('radio', { name: isRight ? /right/ : /wrong/ }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    const last = index === answers.length - 1;
    await user.click(screen.getByRole('button', { name: last ? 'See results' : 'Next' }));
  }
}

const card = () => screen.getByRole('region', { name: 'Lesson completion' });

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('lesson completion card', () => {
  it('asks a new lesson to pass its quiz, with a link to it', async () => {
    renderApp(SETUP, repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    expect(
      within(card()).getByText('Pass the quiz to complete this lesson · up to 40 XP'),
    ).toBeVisible();
    expect(within(card()).getByRole('link', { name: 'Go to the quiz' })).toHaveAttribute(
      'href',
      '#lesson-quiz',
    );
    expect(within(card()).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText(/In progress|^Completed$/)).not.toBeInTheDocument();
  });

  it('moves focus to the quiz when "Go to the quiz" is used', async () => {
    const user = userEvent.setup();
    renderApp(SETUP, repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    await screen.findByRole('region', { name: 'Quiz' }); // the text loads as its own chunk
    await user.click(within(card()).getByRole('link', { name: 'Go to the quiz' }));
    expect(screen.getByRole('region', { name: 'Quiz' })).toHaveFocus();
  });

  it('shows the latest result of an in-progress lesson', async () => {
    seedProgress({ quiz: { '1.01': { correct: 2, total: 3 } } });
    renderApp(SETUP, repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    expect(
      within(card()).getByText(
        'Latest quiz result: 2 of 3 · 27 / 40 XP. Any result opens the next lesson. Get every answer right to complete this one.',
      ),
    ).toBeVisible();
    expect(within(card()).getByRole('link', { name: 'Go to the quiz' })).toBeVisible();
    expect(screen.getByText('In progress · 2/3')).toBeVisible();
  });

  it('says so when the quiz has changed since the saved attempt, and the lesson is not completed', async () => {
    // The saved result is for a two-question quiz, but the quiz has three questions now.
    seedProgress({ quiz: { '1.01': { correct: 2, total: 2 } } });
    renderApp(SETUP, repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    expect(
      within(card()).getByText(
        'This quiz has changed since your last attempt. Take it again to complete the lesson.',
      ),
    ).toBeVisible();
    expect(within(card()).getByRole('link', { name: 'Go to the quiz' })).toBeVisible();
    expect(screen.queryByText(/^Completed$/)).not.toBeInTheDocument();
  });

  it('does not show the changed-quiz message after a normal attempt', async () => {
    seedProgress({ quiz: { '1.01': { correct: 2, total: 3 } } });
    renderApp(SETUP, repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    expect(within(card()).queryByText(/has changed/)).not.toBeInTheDocument();
  });

  it('shows a completed lesson with the date of the latest attempt', async () => {
    seedProgress({ quiz: { '1.01': { correct: 3, total: 3, at: '2026-11-12T12:00:00.000Z' } } });
    renderApp(SETUP, repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    expect(within(card()).getByText('Completed on 12 Nov 2026 · 40 XP')).toBeVisible();
    expect(within(screen.getByRole('main')).getByText('Completed')).toBeVisible();
    expect(within(card()).queryByRole('link')).not.toBeInTheDocument();
  });

  it('writes the completed date in the format of the page language', async () => {
    seedProgress({ quiz: { '1.01': { correct: 3, total: 3, at: '2026-11-12T12:00:00.000Z' } } });
    renderApp('/uk/python-basics/setup', repository());
    await screen.findByRole('heading', { level: 1, name: 'Налаштування' });
    expect(screen.getByText('Завершено 12 лист. 2026 р. · 40 XP')).toBeVisible();
  });

  it('shows Next as locked until the lesson is completed', async () => {
    renderApp(SETUP, repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    expect(screen.queryByRole('link', { name: /^Next/ })).not.toBeInTheDocument();
    const nav = screen.getByRole('navigation', { name: 'Lesson navigation' });
    expect(within(nav).getByText('Locked')).toBeInTheDocument();
  });

  it('opens Next as soon as the quiz is passed', async () => {
    const user = userEvent.setup();
    renderApp(SETUP, repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    await takeQuiz(user, [true, true, true]);
    expect(await screen.findByRole('link', { name: /^Next/ })).toHaveAttribute(
      'href',
      '/en/python-basics/variables',
    );
  });
});

describe('finishing the quiz', () => {
  it('completes the lesson with a perfect score', async () => {
    const user = userEvent.setup();
    renderApp(SETUP, repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    await takeQuiz(user, [true, true, true]);

    expect(await screen.findByText('Lesson completed! +40 XP')).toBeVisible();
    expect(within(card()).getByText(/^Completed on .* · 40 XP$/)).toBeVisible();
    expect(within(screen.getByRole('main')).getByText('Completed')).toBeVisible();
    expect(await screen.findByText('+40')).toBeInTheDocument(); // the XP chip
    expect(useProgressStore.getState().progress.quiz['1.01']).toMatchObject({
      correct: 3,
      total: 3,
    });
  });

  it('saves a partial score as partial XP and keeps the lesson in progress', async () => {
    const user = userEvent.setup();
    renderApp(SETUP, repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    await takeQuiz(user, [true, true, false]);

    expect(
      await screen.findByText(
        'You earned 27 of 40 XP. Get every answer right to complete the lesson.',
      ),
    ).toBeVisible();
    expect(within(card()).getByText(/Latest quiz result: 2 of 3 · 27 \/ 40 XP/)).toBeVisible();
    expect(screen.getByText('In progress · 2/3')).toBeVisible();
  });

  it('replaces a perfect result with a worse retry and takes the XP away', async () => {
    seedProgress({ quiz: { '1.01': { correct: 3, total: 3 } } });
    const user = userEvent.setup();
    renderApp(SETUP, repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    await takeQuiz(user, [true, false, false]);

    expect(
      await screen.findByText(
        'Your result was updated to 1 of 3 (was 3 of 3). −27 XP. Try again to get it back. This lesson is no longer completed.',
      ),
    ).toBeVisible();
    expect(screen.getByText('In progress · 1/3')).toBeVisible();
    expect(screen.queryByText(/^Completed on/)).not.toBeInTheDocument();
    expect(await screen.findByText('−27')).toBeInTheDocument(); // the XP chip
    expect(useProgressStore.getState().progress.quiz['1.01']).toMatchObject({
      correct: 1,
      total: 3,
    });
  });

  it('says so when the result is better or the same as before', async () => {
    seedProgress({ quiz: { '1.01': { correct: 1, total: 3 } } });
    const user = userEvent.setup();
    renderApp(SETUP, repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });

    await takeQuiz(user, [true, true, false]);
    expect(
      await screen.findByText('Better! +14 XP. Get every answer right to complete the lesson.'),
    ).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await takeQuiz(user, [true, false, true]);
    expect(await screen.findByText('Same result as last time: 2 of 3.')).toBeVisible();
  });

  it('says "still perfect" for a second perfect attempt', async () => {
    seedProgress({ quiz: { '1.01': { correct: 3, total: 3 } } });
    const user = userEvent.setup();
    renderApp(SETUP, repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    await takeQuiz(user, [true, true, true]);
    expect(await screen.findByText('Still perfect. Lesson completed.')).toBeVisible();
  });
});

describe('boss levels', () => {
  const BOSS = '/en/mysql-basics/boss';

  it('completes with a button, announces it and moves focus to the completed card', async () => {
    const user = userEvent.setup();
    seedProgress({ quiz: { '2.01': { correct: 3, total: 3 } } });
    renderApp(BOSS, repository());
    await screen.findByRole('heading', { level: 1, name: 'Schema boss' });
    await user.click(screen.getByRole('button', { name: 'Complete boss level · +200 XP' }));

    const done = await screen.findByText(/^Completed on .* · 200 XP$/);
    expect(done.closest('[tabindex="-1"]')).toHaveFocus();
    expect(screen.getByText('Boss level completed! +200 XP')).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByText('Completed')).toBeVisible();
    expect(await screen.findByText('+200')).toBeInTheDocument(); // the XP chip
    expect(screen.queryByRole('button', { name: /Complete boss level/ })).not.toBeInTheDocument();
  });

  it('shows a completed boss without a button', async () => {
    seedProgress({ bosses: { '2.B': '2026-11-12T12:00:00.000Z' } });
    renderApp(BOSS, repository());
    await screen.findByRole('heading', { level: 1, name: 'Schema boss' });
    expect(within(card()).getByText('Completed on 12 Nov 2026 · 200 XP')).toBeVisible();
    expect(within(card()).queryByRole('button')).not.toBeInTheDocument();
  });
});
