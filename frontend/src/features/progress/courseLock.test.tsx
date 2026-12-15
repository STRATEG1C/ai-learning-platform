import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';

// In this fixture MySQL Basics requires Python Basics (lessons 1.01 and 1.02).
const perfect = { correct: 3, total: 3 };
const main = () => within(screen.getByRole('main'));
const sidebar = () => within(screen.getByRole('complementary', { name: 'Courses' }));

async function open(path: string, heading: RegExp | string) {
  renderApp(path, makeFixtureRepository({ withRequires: true }));
  await screen.findByRole('heading', { level: 1, name: heading });
}

describe('a course that requires another one', () => {
  it('is a locked zone and a locked sidebar item until the required course is completed', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    await open('/en', 'Your journey');
    const worldMap = within(main().getByRole('region', { name: 'World map' }));
    const zone = worldMap.getByRole('link', { name: /MySQL Basics/ });
    expect(zone).toHaveAttribute('data-locked');
    expect(zone).toHaveTextContent('Finish Python Basics first');
    const item = await sidebar().findByRole('link', { name: /MySQL Basics/ });
    expect(item).toHaveAttribute('data-locked');
    expect(item).toHaveTextContent('Finish Python Basics first');
  });

  it('opens once every lesson of the required course is completed', async () => {
    seedProgress({ quiz: { '1.01': perfect, '1.02': perfect } });
    await open('/en', 'Your journey');
    const worldMap = within(main().getByRole('region', { name: 'World map' }));
    const zone = worldMap.getByRole('link', { name: /MySQL Basics/ });
    expect(zone).not.toHaveAttribute('data-locked');
    expect(zone).toHaveTextContent('0 / 1 lesson');
  });

  it('shows what to complete on its page, without the map', async () => {
    await open('/en/mysql-basics', 'MySQL Basics');
    const notice = within(main().getByRole('region', { name: 'This course is locked' }));
    expect(notice.getByText('To open it, finish:')).toBeVisible();
    expect(notice.getByRole('listitem')).toHaveTextContent('Python Basics (not completed yet)');
    expect(notice.getByRole('link', { name: 'Go to Python Basics' })).toHaveAttribute(
      'href',
      '/en/python-basics',
    );
    expect(notice.getByRole('link', { name: 'Back to the world map' })).toHaveAttribute(
      'href',
      '/en',
    );
    expect(main().queryByRole('region', { name: 'Course map' })).toBeNull();
    // The sidebar lists the courses instead of a table of contents of a locked course.
    expect(await sidebar().findByRole('navigation', { name: 'Courses' })).toBeVisible();
  });

  it('shows the notice instead of a lesson', async () => {
    await open('/en/mysql-basics/intro', 'Intro');
    expect(main().getByRole('region', { name: 'This course is locked' })).toBeVisible();
    expect(main().queryByText('MySQL intro body')).toBeNull();
  });
});
