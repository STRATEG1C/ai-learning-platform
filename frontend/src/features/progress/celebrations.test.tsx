import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { celebrate } from '@/lib/confetti';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';
import { useProgressStore } from './progressStore';

vi.mock('@/lib/confetti', () => ({
  celebrate: vi.fn(),
  originOf: () => ({ x: 10, y: 20 }),
}));

// Fixture XP: 1.01 = 40, 1.02 = 45, 2.01 = 40, boss 2.B = 200. Level 2 starts at 100 XP.
// Lesson 1.01 gets a three-question quiz where option "right" is the answer.
const QUIZ = ['Q1', 'Q2', 'Q3']
  .map((q) => `- question: ${q}\n  options: ["right", "wrong"]\n  answer: 0`)
  .join('\n');
const SETUP_BODY = `Setup body EN\n\n\`\`\`quiz\n${QUIZ}\n\`\`\``;
const repository = () => makeFixtureRepository({ setupBody: SETUP_BODY, withBoss: true });
const perfect = { correct: 3, total: 3 };

async function takeQuiz(user: ReturnType<typeof userEvent.setup>, answers: boolean[]) {
  for (const [index, isRight] of answers.entries()) {
    await user.click(screen.getByRole('radio', { name: isRight ? /right/ : /wrong/ }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    const last = index === answers.length - 1;
    await user.click(screen.getByRole('button', { name: last ? 'See results' : 'Next' }));
  }
}

beforeEach(() => {
  vi.mocked(celebrate).mockClear();
  vi.spyOn(Math, 'random').mockReturnValue(0);
});

const record = (id: string, result: { correct: number; total: number }) =>
  act(() => {
    useProgressStore.getState().recordQuiz(id, result);
  });

describe('quiz celebration', () => {
  it('fires a small burst when an attempt completes the lesson', async () => {
    const user = userEvent.setup();
    renderApp('/en/python-basics/setup', repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    await screen.findByRole('region', { name: 'Quiz' });
    expect(celebrate).not.toHaveBeenCalled(); // not on page load
    await takeQuiz(user, [true, true, true]);
    expect(celebrate).toHaveBeenCalledTimes(1);
    expect(celebrate).toHaveBeenCalledWith({ origin: { x: 10, y: 20 }, intensity: 'small' });
  });

  it('stays quiet for a partial score', async () => {
    const user = userEvent.setup();
    renderApp('/en/python-basics/setup', repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    await screen.findByRole('region', { name: 'Quiz' });
    await takeQuiz(user, [true, false, true]);
    expect(celebrate).not.toHaveBeenCalled();
  });

  it('stays quiet for a second perfect attempt of a lesson that was already completed', async () => {
    const user = userEvent.setup();
    seedProgress({ quiz: { '1.01': perfect } });
    renderApp('/en/python-basics/setup', repository());
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    await screen.findByRole('region', { name: 'Quiz' });
    await takeQuiz(user, [true, true, true]);
    expect(celebrate).not.toHaveBeenCalled();
  });
});

describe('boss celebration', () => {
  it('fires a big burst when the boss level is completed', async () => {
    const user = userEvent.setup();
    seedProgress({ quiz: { '2.01': perfect } });
    renderApp('/en/mysql-basics/boss', repository());
    await user.click(await screen.findByRole('button', { name: /Complete boss level/ }));
    expect(celebrate).toHaveBeenCalledWith({ origin: { x: 10, y: 20 }, intensity: 'big' });
  });

  it('is quiet when a completed boss level is opened', async () => {
    seedProgress({ bosses: { '2.B': true } });
    renderApp('/en/mysql-basics/boss', repository());
    await screen.findByRole('heading', { level: 1, name: 'Schema boss' });
    expect(celebrate).not.toHaveBeenCalled();
  });
});

describe('level up and course completion', () => {
  const bigCalls = () =>
    vi.mocked(celebrate).mock.calls.filter(([options]) => options.intensity === 'big');

  it('fires a big burst on level up from an action in this tab', async () => {
    seedProgress({ quiz: { '1.01': perfect } }); // 40 XP
    renderApp('/en', repository());
    await screen.findByRole('link', { name: /Lv 1\./ });
    record('1.02', perfect); // 85 XP: still level 1
    expect(bigCalls()).toHaveLength(0);
    record('2.01', perfect); // 125 XP: level 2
    await screen.findByRole('link', { name: /Lv 2\./ });
    expect(bigCalls()).toHaveLength(1);
  });

  it('is quiet when the page loads at a higher level', async () => {
    seedProgress({ quiz: { '1.01': perfect, '1.02': perfect, '2.01': perfect } });
    renderApp('/en', repository());
    await screen.findByRole('link', { name: /Lv 2\./ });
    expect(celebrate).not.toHaveBeenCalled();
  });

  it('is quiet for a reset and for a change made in another tab', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    renderApp('/en', repository());
    await screen.findByRole('link', { name: /Lv 1\./ });
    // Another tab: the store gets new progress without a local change.
    act(() => {
      useProgressStore.setState((state) => ({
        progress: {
          ...state.progress,
          quiz: Object.fromEntries(
            ['1.01', '1.02', '2.01'].map((id) => [
              id,
              { ...perfect, at: '2026-11-12T12:00:00.000Z' },
            ]),
          ),
          bosses: { '2.B': { completedAt: '2026-11-12T12:00:00.000Z' } },
        },
      }));
    });
    await screen.findByRole('link', { name: /Lv 2\./ });
    act(() => useProgressStore.getState().reset());
    await screen.findByRole('link', { name: /Lv 1\./ });
    expect(celebrate).not.toHaveBeenCalled();
  });

  it('fires a big burst from the center of the screen when every course becomes completed', async () => {
    seedProgress({ quiz: { '1.01': perfect, '1.02': perfect, '2.01': perfect } });
    renderApp('/en', repository());
    await screen.findByRole('link', { name: /Lv 2\./ });
    act(() => {
      useProgressStore.getState().completeBoss('2.B');
    });
    await screen.findByRole('heading', { name: /You completed every course/ });
    // 325 XP is still level 2, so this is the burst for the finished course only.
    expect(bigCalls()).toHaveLength(1);
  });

  it('does not fire when the course is already completed on load', async () => {
    seedProgress({
      quiz: { '1.01': perfect, '1.02': perfect, '2.01': perfect },
      bosses: { '2.B': true },
    });
    renderApp('/en', repository());
    await screen.findByRole('heading', { name: /You completed every course/ });
    expect(celebrate).not.toHaveBeenCalled();
  });
});
