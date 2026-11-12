import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { seedProgress } from '@/test/seedProgress';
import { renderWithProviders } from '@/test/renderWithProviders';
import { useProgressStore } from './progressStore';
import { XpChip } from './XpChip';

// Fixture XP: 1.01 = 40, 1.02 = 45, 2.01 = 40, boss 2.B = 200. Level 2 starts at 100 XP.
const repository = () => makeFixtureRepository({ withBoss: true });
const perfect = { correct: 3, total: 3 };

/** The chip suspends while the course loads, so the first render goes inside an awaited act(). */
async function renderChip() {
  await act(async () => {
    renderWithProviders(<XpChip />, '/en', repository());
  });
  return screen.findByRole('link', { name: /XP Lv \d/ });
}

const record = (id: string, result: { correct: number; total: number }) =>
  act(() => {
    useProgressStore.getState().recordQuiz(id, result);
  });

describe('XpChip', () => {
  it('shows 0 XP and level 1 on a fresh start', async () => {
    const chip = await renderChip();
    expect(chip).toHaveTextContent('0 XP');
    expect(chip).toHaveTextContent('Lv 1');
    expect(chip).toHaveAccessibleName('0 XP Lv 1. 100 XP to level 2.');
    expect(chip).toHaveAttribute('href', '/en/profile');
  });

  it('shows XP, level and a decorative progress bar', async () => {
    seedProgress({
      quiz: { '1.01': perfect, '1.02': perfect, '2.01': perfect },
      bosses: { '2.B': true },
    });
    const chip = await renderChip();
    expect(chip).toHaveTextContent('325 XP');
    expect(chip).toHaveTextContent('Lv 2');
    expect(chip).toHaveAccessibleName('325 XP Lv 2. 75 XP to level 3.');
    // The bar is only a picture: the link's name already says where the learner stands.
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    const bar = chip.querySelector('[aria-hidden="true"][class*="track"]');
    expect(bar?.firstElementChild).toHaveStyle({ '--fraction': '0.75' });
  });

  it('shows no change on the first render, even with saved progress', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    await renderChip();
    expect(screen.queryByText(/^[+−]\d/)).not.toBeInTheDocument();
  });

  it('shows "+N" after XP goes up', async () => {
    await renderChip();
    record('1.01', perfect);
    expect(await screen.findByText('+40')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^40 XP Lv 1/ })).toBeInTheDocument();
  });

  it('shows "−N" after XP goes down', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    await renderChip();
    record('1.01', { correct: 1, total: 3 }); // 13 of 40 XP
    expect(await screen.findByText('−27')).toBeInTheDocument();
    expect(screen.queryByText(/^\+/)).not.toBeInTheDocument();
  });

  it('shows nothing when the result does not change the XP', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    await renderChip();
    record('1.01', perfect);
    expect(screen.queryByText(/^[+−]\d/)).not.toBeInTheDocument();
  });

  it('does not animate for a reset or a change that arrives from another tab', async () => {
    await renderChip();
    act(() => {
      seedProgress({ quiz: { '1.01': perfect } }); // as if another tab changed it
    });
    expect(await screen.findByRole('link', { name: /^40 XP Lv 1/ })).toBeInTheDocument();
    expect(screen.queryByText(/^[+−]\d/)).not.toBeInTheDocument();
    act(() => {
      useProgressStore.getState().reset();
    });
    expect(await screen.findByRole('link', { name: /^0 XP Lv 1/ })).toBeInTheDocument();
    expect(screen.queryByText(/^[+−]\d/)).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('announces a level up', async () => {
    seedProgress({ quiz: { '1.01': perfect, '1.02': perfect } }); // 85 XP
    await renderChip();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    record('2.01', perfect); // 125 XP
    expect(await screen.findByText('Level up! You reached level 2.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Level up! You reached level 2.');
    expect(screen.getByRole('link', { name: /Lv 2\./ })).toHaveAttribute('data-bounce', 'true');
  });

  it('does not announce a level change down', async () => {
    seedProgress({ quiz: { '1.01': perfect, '1.02': perfect, '2.01': perfect } }); // 125 XP
    await renderChip();
    record('2.01', { correct: 0, total: 3 }); // 85 XP, level 1
    expect(await screen.findByText('−40')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Lv 1\./ })).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
