import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';

// Fixture: 1.01 (40 XP), 1.02 (45 XP) in python-basics, 2.01 (40 XP) and the boss 2.B (200 XP).
const repository = () => makeFixtureRepository({ withBoss: true });

async function openProfile(path = '/en/profile') {
  renderApp(path, repository());
  await screen.findByRole('heading', { level: 1, name: /profile|профіль/i });
  return within(screen.getByRole('main'));
}

describe('ProfilePage: empty state', () => {
  it('shows the level card and a start button instead of the stats', async () => {
    const main = await openProfile();
    expect(main.getByText('0 XP')).toBeVisible();
    expect(main.getByRole('img', { name: 'Level 1 badge' })).toBeVisible();
    expect(main.getByRole('heading', { name: "Your journey hasn't started yet" })).toBeVisible();
    expect(main.getByRole('link', { name: 'Start the journey' })).toHaveAttribute(
      'href',
      '/en/python-basics/setup',
    );
    expect(main.queryByRole('term')).not.toBeInTheDocument();
    expect(main.queryByRole('heading', { name: 'Sections' })).not.toBeInTheDocument();
    expect(main.queryByRole('heading', { name: 'Boss badges' })).not.toBeInTheDocument();
  });

  it('sets the tab title', async () => {
    await openProfile();
    expect(document.title).toBe('Your profile · Python Journey');
  });
});

describe('ProfilePage: with progress', () => {
  const seed = () =>
    seedProgress({
      quiz: { '1.01': { correct: 3, total: 3 }, '1.02': { correct: 1, total: 3 } },
      bosses: { '2.B': '2026-11-12T12:00:00.000Z' },
    });

  it('shows XP, the level and the progress to the next one', async () => {
    seed();
    const main = await openProfile();
    // 40 + round(45 / 3) + 200 = 255 XP: level 2 (100..400).
    expect(main.getByText('255 XP')).toBeVisible();
    expect(main.getByRole('img', { name: 'Level 2 badge' })).toBeVisible();
    expect(main.getByRole('progressbar', { name: 'Progress to the next level' })).toHaveAttribute(
      'aria-valuetext',
      '145 XP to level 3',
    );
  });

  it('shows the four stats as a description list', async () => {
    seed();
    const main = await openProfile();
    const stat = (name: string) => {
      const term = main.getByText(name, { selector: 'dt' });
      return term.nextElementSibling?.textContent;
    };
    expect(stat('Lessons completed')).toBe('2 / 4'); // 1.01 and the boss
    expect(stat('Quizzes passed')).toBe('1 / 3');
    expect(stat('Average score')).toBe('67%'); // (1 + 1/3) / 2
    expect(stat('Boss levels')).toBe('1 / 1');
  });

  it('shows a dash for the average when no quiz was taken', async () => {
    seedProgress({ bosses: { '2.B': true } });
    const main = await openProfile();
    const term = main.getByText('Average score', { selector: 'dt' });
    expect(term.nextElementSibling).toHaveTextContent('—');
    expect(term.nextElementSibling).toHaveTextContent('No quizzes taken yet');
  });

  it('has one card per section with counts, XP and a link', async () => {
    seed();
    const main = await openProfile();
    const cards = main.getAllByRole('listitem').filter((item) => item.querySelector('h3'));
    expect(cards).toHaveLength(2);
    const card = (index: number) => within(cards[index] ?? document.body);
    expect(card(0).getByRole('heading', { name: /Python Basics/ })).toBeVisible();
    expect(card(0).getByText('1 / 2 lessons')).toBeVisible();
    expect(card(0).getByText('55 / 85 XP')).toBeVisible();
    expect(card(0).getByRole('link', { name: 'Open section Python Basics' })).toHaveAttribute(
      'href',
      '/en/python-basics',
    );
    expect(card(1).getByText('1 / 2 lessons')).toBeVisible();
    expect(card(1).getByText('200 / 240 XP')).toBeVisible();
  });

  it('shows an earned boss badge with its date, linking to the boss', async () => {
    seed();
    const main = await openProfile();
    const badge = main.getByRole('link', { name: /Schema boss/ });
    expect(badge).toHaveTextContent('Completed on 12 Nov 2026');
    expect(badge).toHaveAttribute('href', '/en/mysql-basics/boss');
    expect(badge).toHaveAttribute('data-earned', 'true');
  });

  it('shows a boss that is not earned yet as "Not yet"', async () => {
    seedProgress({ quiz: { '1.01': { correct: 3, total: 3 } } });
    const main = await openProfile();
    const badge = main.getByRole('link', { name: /Schema boss/ });
    expect(badge).toHaveTextContent('Not yet');
    expect(badge).toHaveAttribute('data-earned', 'false');
  });

  it('is translated', async () => {
    seed();
    const main = await openProfile('/uk/profile');
    expect(main.getByRole('heading', { name: 'Розділи' })).toBeVisible();
    expect(main.getByRole('heading', { name: 'Значки босів' })).toBeVisible();
    expect(main.getByText('Завершено уроків', { selector: 'dt' })).toBeVisible();
  });
});
