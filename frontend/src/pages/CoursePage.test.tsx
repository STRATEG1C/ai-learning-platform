import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';

const perfect = { correct: 3, total: 3 };
const main = () => within(screen.getByRole('main'));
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
    // Only the row at the top: the map has no banner of its own on the course page.
    const bar = main().getByRole('progressbar', { name: 'Course progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '1');
    expect(courseMap().queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
  });

  it('has no Continue card', async () => {
    await openCourse();
    expect(main().queryByRole('region', { name: /Continue learning/ })).not.toBeInTheDocument();
  });

  it('shows the short description and opens the full one with "More details"', async () => {
    const user = userEvent.setup();
    await openCourse();
    expect(main().getByText('Intro EN')).not.toBeVisible();
    const more = main().getByRole('button', { name: 'More details' });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    await user.click(more);
    expect(main().getByText('Intro EN')).toBeVisible();
    const less = main().getByRole('button', { name: 'Fewer details' });
    expect(less).toHaveAttribute('aria-expanded', 'true');
    await user.click(less);
    expect(main().getByText('Intro EN')).not.toBeVisible();
  });

  it('draws only this course on its map, without a link to itself', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    await openCourse();
    const hrefs = courseMap()
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/en/python-basics/setup', '/en/python-basics/variables']);
  });

  it('shows a planned course as coming soon, with its requirements', async () => {
    seedProgress({ quiz: { '1.01': perfect, '1.02': perfect } });
    renderApp('/en/fastapi', makeFixtureRepository({ withPlanned: true }));
    await screen.findByRole('heading', { level: 1, name: 'FastAPI' });
    const notice = within(main().getByRole('region', { name: 'Coming soon' }));
    expect(notice.getByText(/no lessons yet/)).toBeVisible();
    expect(notice.getByRole('listitem')).toHaveTextContent(
      'MySQL Basics or Python Basics (completed)',
    );
    expect(notice.getByRole('link', { name: 'Python Basics' })).toHaveAttribute(
      'href',
      '/en/python-basics',
    );
    expect(notice.queryByRole('link', { name: /Go to/ })).not.toBeInTheDocument();
    expect(main().queryByRole('region', { name: 'Course map' })).not.toBeInTheDocument();
    expect(main().queryByRole('progressbar')).not.toBeInTheDocument();
    expect(main().queryByRole('button', { name: 'More details' })).not.toBeInTheDocument();
  });
});
