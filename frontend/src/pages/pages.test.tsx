import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/renderWithProviders';

const FALLBACK = 'Not translated yet, showing English';

describe('content pages', () => {
  it('shows a translated lesson without a fallback notice', async () => {
    renderApp('/uk/python-basics/setup');
    expect(await screen.findByRole('heading', { level: 1, name: 'Налаштування' })).toBeVisible();
    expect(await screen.findByText(/Тіло уроку UK/)).toBeInTheDocument();
    expect(screen.queryByText(/Ще не перекладено/)).not.toBeInTheDocument();
  });

  it('shows English with a fallback notice for an untranslated lesson', async () => {
    renderApp('/uk/python-basics/variables');
    expect(await screen.findByRole('heading', { level: 1, name: 'Variables' })).toBeVisible();
    expect(screen.getByText('Ще не перекладено, показано англійською')).toBeVisible();
    expect(await screen.findByText(/Variables body EN/)).toBeInTheDocument();
  });

  it('shows the lesson facts', async () => {
    renderApp('/en/python-basics/setup');
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    expect(screen.getByText('1.01')).toBeInTheDocument();
    expect(screen.getByText('30 minutes')).toBeInTheDocument();
    expect(screen.getByText('40 XP')).toBeInTheDocument();
    expect(screen.queryByText(FALLBACK)).not.toBeInTheDocument();
  });

  it('shows the section with its intro and a list of lessons', async () => {
    renderApp('/en/python-basics');
    expect(await screen.findByRole('heading', { level: 1, name: 'Python Basics' })).toBeVisible();
    expect(screen.getByText(/Intro EN/)).toBeInTheDocument();
    const items = within(screen.getByRole('main'))
      .getAllByRole('link')
      .filter((a) => a.getAttribute('href')?.startsWith('/en/python-basics/'));
    expect(items.map((a) => a.getAttribute('href'))).toEqual([
      '/en/python-basics/setup',
      '/en/python-basics/variables',
    ]);
  });

  it('shows the 404 page inside the shell for an unknown lesson or section', async () => {
    renderApp('/en/python-basics/nope');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'You wandered off the map' }),
    ).toBeVisible();
    expect(screen.getByRole('banner')).toBeVisible();

    renderApp('/en/unknown-section');
    expect(
      (await screen.findAllByRole('heading', { level: 1, name: 'You wandered off the map' }))
        .length,
    ).toBeGreaterThan(0);
  });

  it('shows translation coverage in the language switcher', async () => {
    renderApp('/en/settings');
    const header = within(await screen.findByRole('banner'));
    expect(await header.findByRole('option', { name: 'Українська (40%)' })).toBeInTheDocument();
    expect(header.getByRole('option', { name: 'English' })).toBeInTheDocument();
  });

  it('shows an error panel with a way back for unexpected errors', async () => {
    const broken = {
      getCourse: () => Promise.reject(new Error('boom')),
      getSectionIntro: () => Promise.reject(new Error('boom')),
      getLesson: () => Promise.reject(new Error('boom')),
      getCoverage: () => Promise.resolve({ en: 100, uk: 0 }),
    };
    renderApp('/en/python-basics', broken);
    expect(await screen.findByRole('heading', { name: 'Something went wrong' })).toBeVisible();
    expect(screen.getByRole('banner')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to the course' })).toHaveAttribute('href', '/en');
  });
});
