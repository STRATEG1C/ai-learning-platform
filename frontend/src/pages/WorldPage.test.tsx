import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';

const repository = () => makeFixtureRepository({ withBoss: true, withPlanned: true });
const perfect = { correct: 3, total: 3 };

async function openHome(path = '/en') {
  const view = renderApp(path, repository());
  await screen.findByRole('heading', { level: 1, name: 'Your journey' });
  await screen.findByRole('region', { name: /Continue learning|You completed/ });
  return view;
}

const card = () => screen.getByRole('region', { name: /Continue learning|You completed/ });

describe('WorldPage progress', () => {
  it('shows the course progress, rounded down', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    await openHome();
    // 1 of 4 lessons.
    expect(screen.getByText('1 / 4 lessons · 25%')).toBeVisible();
    expect(screen.getByRole('progressbar', { name: 'Overall progress' })).toHaveAttribute(
      'aria-valuenow',
      '1',
    );
  });

  it('does not show 100% before every course is finished', async () => {
    seedProgress({ quiz: { '1.01': perfect, '1.02': perfect, '2.01': perfect } });
    await openHome();
    expect(screen.getByText('3 / 4 lessons · 75%')).toBeVisible();
  });
});

describe('Continue card', () => {
  it('starts the journey on a fresh start', async () => {
    await openHome();
    const link = within(card()).getByRole('link', { name: 'Start the journey' });
    expect(link).toHaveAttribute('href', '/en/python-basics/setup');
    expect(card()).toHaveTextContent('Python Basics');
    expect(card()).toHaveTextContent('1.01');
    expect(card()).toHaveTextContent('Setup');
  });

  it('continues with the first lesson without a result, even after a low score', async () => {
    seedProgress({ quiz: { '1.01': { correct: 0, total: 3 } } });
    await openHome();
    const link = within(card()).getByRole('link', { name: 'Continue' });
    expect(link).toHaveAttribute('href', '/en/python-basics/variables');
  });

  it('continues in the course the learner worked in last', async () => {
    seedProgress({
      quiz: {
        '1.01': { ...perfect, at: '2026-11-01T10:00:00.000Z' },
        '2.01': { ...perfect, at: '2026-11-02T10:00:00.000Z' },
      },
    });
    await openHome();
    const link = within(card()).getByRole('link', { name: 'Continue' });
    expect(link).toHaveAttribute('href', '/en/mysql-basics/boss');
  });

  it('comes back to a lesson that is not completed once every lesson has a result', async () => {
    seedProgress({
      quiz: { '1.01': perfect, '1.02': { correct: 2, total: 3 }, '2.01': perfect },
      bosses: { '2.B': true },
    });
    await openHome();
    const link = within(card()).getByRole('link', { name: 'Continue' });
    expect(link).toHaveAttribute('href', '/en/python-basics/variables');
    expect(card()).toHaveTextContent('In progress · 2/3');
  });

  it('shows a celebration and a profile link when everything is completed', async () => {
    seedProgress({
      quiz: { '1.01': perfect, '1.02': perfect, '2.01': perfect },
      bosses: { '2.B': true },
    });
    await openHome();
    expect(card()).toHaveTextContent('You completed every course! 🎉');
    expect(within(card()).getByRole('link', { name: 'See your profile' })).toHaveAttribute(
      'href',
      '/en/profile',
    );
    expect(within(card()).queryByRole('link', { name: /Continue|Start/ })).not.toBeInTheDocument();
    expect(screen.getByText('4 / 4 lessons · 100%')).toBeVisible();
  });
});

describe('world map', () => {
  const worldMap = () => within(screen.getByRole('region', { name: 'World map' }));

  it('has a zone link per course, in course order, with its progress', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    await openHome();
    const links = worldMap().getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/en/python-basics',
      '/en/mysql-basics',
      '/en/fastapi',
    ]);
    expect(links[0]).toHaveTextContent('Python Basics1 / 2 lessons');
    expect(links[0]).toHaveTextContent('1 / 2 lessons');
  });

  it('marks the course worked in last, even when it is done', async () => {
    seedProgress({
      quiz: {
        '2.01': { ...perfect, at: '2026-11-10T10:00:00.000Z' },
        '1.01': { ...perfect, at: '2026-11-11T10:00:00.000Z' },
        '1.02': { ...perfect, at: '2026-11-12T10:00:00.000Z' },
      },
    });
    await openHome();
    const [basics, mysql] = worldMap().getAllByRole('link') as [HTMLElement, HTMLElement];
    expect(basics).toHaveTextContent('You are here');
    expect(mysql).not.toHaveTextContent('You are here');
  });

  it('moves the mark to another course after working there', async () => {
    seedProgress({
      quiz: {
        '1.01': { ...perfect, at: '2026-11-11T10:00:00.000Z' },
        '2.01': { correct: 1, total: 3, at: '2026-11-12T10:00:00.000Z' },
      },
    });
    await openHome();
    const [basics, mysql] = worldMap().getAllByRole('link') as [HTMLElement, HTMLElement];
    expect(mysql).toHaveTextContent('You are here');
    expect(basics).not.toHaveTextContent('You are here');
  });

  it('marks the course of the first lesson before any progress', async () => {
    await openHome();
    const [basics, mysql] = worldMap().getAllByRole('link') as [HTMLElement, HTMLElement];
    expect(basics).toHaveTextContent('You are here');
    expect(mysql).not.toHaveTextContent('You are here');
  });

  it('shows a planned course as a locked zone that links to its page', async () => {
    await openHome();
    const planned = worldMap().getByRole('link', { name: /FastAPI/ });
    expect(planned).toHaveTextContent('Coming soon');
    expect(planned).toHaveAttribute('href', '/en/fastapi');
  });

  it('has zoom controls', async () => {
    await openHome();
    for (const name of ['Zoom in', 'Zoom out', 'Show the whole map']) {
      expect(worldMap().getByRole('button', { name })).toBeVisible();
    }
  });
});
