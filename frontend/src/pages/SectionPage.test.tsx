import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';

const cards = () =>
  within(screen.getByRole('main'))
    .getAllByRole('link')
    .filter((a) => a.getAttribute('href')?.startsWith('/en/python-basics/'));

async function openSection() {
  renderApp('/en/python-basics');
  await screen.findByRole('heading', { level: 1, name: 'Python Basics' });
}

describe('SectionPage progress', () => {
  it('marks the first lesson "You are here" on a fresh start', async () => {
    await openSection();
    const [first, second] = cards();
    expect(first).toHaveTextContent('You are here');
    expect(second).not.toHaveTextContent('You are here');
    expect(within(first as HTMLElement).getByText('Not started')).toBeInTheDocument();
    expect(screen.getByText('0 / 2 completed')).toBeVisible();
  });

  it('shows statuses, the in-progress score and the current lesson', async () => {
    seedProgress({ quiz: { '1.01': { correct: 3, total: 3 }, '1.02': { correct: 2, total: 3 } } });
    await openSection();
    const [first, second] = cards() as [HTMLElement, HTMLElement];
    expect(within(first).getByText('Completed')).toBeInTheDocument();
    expect(first).not.toHaveTextContent('You are here');
    expect(within(second).getByText('In progress')).toBeInTheDocument();
    expect(second).toHaveTextContent('2 / 3');
    expect(second).toHaveTextContent('You are here');
    expect(screen.getByText('1 / 2 completed')).toBeVisible();
    expect(screen.getByRole('progressbar', { name: 'Section progress' })).toHaveAttribute(
      'aria-valuenow',
      '1',
    );
  });

  it('has no current lesson in a finished section, and every card is a link', async () => {
    seedProgress({ quiz: { '1.01': { correct: 3, total: 3 }, '1.02': { correct: 3, total: 3 } } });
    await openSection();
    // The next lesson of the course (2.01) is the current one, not one in this section.
    expect(screen.queryByText('You are here')).not.toBeInTheDocument();
    expect(cards().map((a) => a.getAttribute('href'))).toEqual([
      '/en/python-basics/setup',
      '/en/python-basics/variables',
    ]);
  });
});
