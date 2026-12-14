import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';

const perfect = { correct: 3, total: 3 };
const main = () => within(screen.getByRole('main'));
const card = () => main().getByRole('region', { name: /Continue learning|You completed/ });
const courseMap = () => within(main().getByRole('region', { name: 'Course map' }));

async function openCourse(path = '/en/python-basics') {
  renderApp(path, makeFixtureRepository({ withPlanned: true }));
  await screen.findByRole('heading', { level: 1, name: /Python Basics|MySQL Basics/ });
}

describe('CoursePage', () => {
  it('shows the course progress', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    await openCourse();
    expect(main().getByText('1 / 2 completed')).toBeVisible();
    // The first bar is in the header; the map's banner has the same one.
    const [bar] = main().getAllByRole('progressbar', { name: 'Course progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '1');
  });

  it('continues with the first open lesson of this course only', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    await openCourse('/en/mysql-basics');
    expect(within(card()).getByRole('link', { name: 'Start the journey' })).toHaveAttribute(
      'href',
      '/en/mysql-basics/intro',
    );
  });

  it('celebrates a finished course and leads back to the world map', async () => {
    seedProgress({ quiz: { '1.01': perfect, '1.02': perfect } });
    await openCourse();
    expect(card()).toHaveTextContent('You completed this course! 🎉');
    expect(within(card()).getByRole('link', { name: 'Choose the next course' })).toHaveAttribute(
      'href',
      '/en',
    );
  });

  it('keeps the intro in a closed "About this course" block', async () => {
    await openCourse();
    const summary = main().getByText('About this course');
    expect(summary.closest('details')).not.toHaveAttribute('open');
    expect(summary.closest('details')).toHaveTextContent('Intro EN');
  });

  it('draws only this course on its map, without a link to itself', async () => {
    await openCourse();
    const hrefs = courseMap()
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/en/python-basics/setup', '/en/python-basics/variables']);
  });

  it('shows the 404 page for a planned course', async () => {
    renderApp('/en/fastapi', makeFixtureRepository({ withPlanned: true }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'You wandered off the map' }),
    ).toBeVisible();
  });
});
