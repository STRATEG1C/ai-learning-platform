import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { setViewportWidth } from '@/test/matchMedia';
import { renderApp } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';

const repository = () => makeFixtureRepository({ withBoss: true, withPlanned: true });
const sidebar = (name = 'Courses') => within(screen.getByRole('complementary', { name }));

async function open(path: string) {
  const view = renderApp(path, repository());
  await screen.findByRole('heading', { level: 1 });
  return view;
}

describe('sidebar course list', () => {
  it('lists every course under its category, planned ones as coming soon', async () => {
    seedProgress({ quiz: { '1.01': { correct: 3, total: 3 } } });
    await open('/en');
    const nav = within(await sidebar().findByRole('navigation', { name: 'Courses' }));
    const links = nav.getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/en/python-basics',
      '/en/fastapi',
      '/en/mysql-basics',
    ]);
    expect(links[0]).toHaveTextContent(/^Python Basics/);
    expect(links[0]).toHaveTextContent('1 / 2 lessons');
    expect(links[1]).toHaveTextContent('FastAPI');
    expect(links[1]).toHaveTextContent('Coming soon');
    expect(nav.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Programming languages',
      'Frameworks and libraries',
      'Databases',
    ]);
    expect(nav.getByRole('list', { name: 'Databases' })).toHaveTextContent('MySQL Basics');
  });

  it('is shown on pages outside a course too', async () => {
    await open('/en/profile');
    expect(await sidebar().findByRole('navigation', { name: 'Courses' })).toBeVisible();
  });
});

describe('sidebar table of contents', () => {
  it('shows the open course: back link, map, group headings and lessons', async () => {
    await open('/en/python-basics/setup');
    const nav = within(await sidebar().findByRole('navigation', { name: 'Python Basics' }));
    expect(nav.getByRole('link', { name: /All courses/ })).toHaveAttribute('href', '/en');
    expect(nav.getByRole('link', { name: 'Course map' })).toHaveAttribute(
      'href',
      '/en/python-basics',
    );
    expect(nav.getByRole('heading', { level: 3, name: 'Getting started' })).toBeVisible();
    const current = nav.getByRole('link', { current: 'page' });
    expect(current).toHaveAttribute('href', '/en/python-basics/setup');
    expect(current).toHaveTextContent(/^Setup30 min · 40 XP/);
    expect(current).not.toHaveTextContent('1.01');
    expect(current).toHaveTextContent('Not started');
  });

  it('lists a course without groups flat, with the boss last', async () => {
    seedProgress({ quiz: { '2.01': { correct: 3, total: 3 } } });
    await open('/en/mysql-basics');
    const nav = within(await sidebar().findByRole('navigation', { name: 'MySQL Basics' }));
    const lessons = nav
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'))
      .filter((href) => href?.split('/').length === 4);
    expect(lessons).toEqual(['/en/mysql-basics/intro', '/en/mysql-basics/boss']);
    expect(nav.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
  });

  it('shows a locked lesson without a link until the one before it is completed', async () => {
    await open('/en/mysql-basics');
    const nav = within(await sidebar().findByRole('navigation', { name: 'MySQL Basics' }));
    expect(nav.queryByRole('link', { name: /Schema boss/ })).not.toBeInTheDocument();
    const locked = nav.getByText('Schema boss').closest('[aria-disabled="true"]');
    expect(locked).toHaveTextContent('Locked');
  });

  it('shows the time and XP of each lesson', async () => {
    await open('/en/python-basics');
    const nav = within(await sidebar().findByRole('navigation', { name: 'Python Basics' }));
    expect(nav.getByRole('link', { name: /Setup/ })).toHaveTextContent('30 min · 40 XP');
  });

  it('translates group titles', async () => {
    await open('/uk/python-basics');
    expect(
      await sidebar('Курси').findByRole('heading', { level: 3, name: 'Початок' }),
    ).toBeVisible();
  });
});

describe('sidebar on a wide screen', () => {
  it('collapses to a rail and remembers it', async () => {
    const user = userEvent.setup();
    await open('/en');
    await sidebar().findByRole('navigation', { name: 'Courses' });
    await user.click(sidebar().getByRole('button', { name: 'Collapse the sidebar' }));
    expect(sidebar().queryByRole('navigation')).not.toBeInTheDocument();
    expect(useSettingsStore.getState().sidebarCollapsed).toBe(true);
    await user.click(sidebar().getByRole('button', { name: 'Expand the sidebar' }));
    expect(sidebar().getByRole('navigation', { name: 'Courses' })).toBeVisible();
  });

  it('has no drawer button', async () => {
    await open('/en');
    expect(screen.queryByRole('button', { name: 'Open the course menu' })).not.toBeInTheDocument();
  });
});

describe('sidebar below 1024px', () => {
  it('is a drawer opened from the header, closed by its button and by navigating', async () => {
    setViewportWidth(800);
    const user = userEvent.setup();
    await open('/en');
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    const button = screen.getByRole('button', { name: 'Open the course menu' });
    expect(button).toHaveAttribute('aria-expanded', 'false');

    await user.click(button);
    const drawer = within(screen.getByRole('dialog', { name: 'Courses' }));
    expect(button).toHaveAttribute('aria-expanded', 'true');
    await user.click(drawer.getByRole('button', { name: 'Close the course menu' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(button);
    const link = await within(screen.getByRole('dialog')).findByRole('link', {
      name: /Python Basics/,
    });
    await user.click(link);
    await screen.findByRole('heading', { level: 1, name: 'Python Basics' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
