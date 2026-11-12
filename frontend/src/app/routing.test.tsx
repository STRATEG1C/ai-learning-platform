import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/renderWithProviders';
import { makeFixtureRepository } from '@/test/fixtureContent';

describe('routing', () => {
  it('redirects / to a locale', async () => {
    const { router } = renderApp('/');
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/en');
  });

  it('redirects an unsupported language to en, keeping the rest and the query', async () => {
    const { router } = renderApp('/xx/settings?a=1');
    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/en/settings');
    expect(router.state.location.search).toBe('?a=1');
  });

  it('renders the profile page, not the section page, for /uk/profile', async () => {
    renderApp('/uk/profile');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Твій профіль' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Python Basics')).not.toBeInTheDocument();
  });

  it('keeps the path when the first segment is not a locale code', async () => {
    const { router } = renderApp('/python-basics');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Python Basics' }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/en/python-basics');
  });

  it('replaces an unsupported locale code', async () => {
    const { router } = renderApp('/de/settings');
    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/en/settings');
  });

  it('renders the section page for other single segments', async () => {
    renderApp('/en/python-basics');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Python Basics' }),
    ).toBeInTheDocument();
  });

  it('renders the lesson page with both params', async () => {
    renderApp('/en/python-basics/variables');
    expect(await screen.findByRole('heading', { level: 1, name: 'Variables' })).toBeInTheDocument();
  });

  it('renders the 404 page for an unknown nested path', async () => {
    renderApp('/en/a/b/c');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'You wandered off the map' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the course map' })).toHaveAttribute(
      'href',
      '/en?view=map',
    );
  });

  it('has the developer page at /en/dev in development, and a footer link to it', async () => {
    renderApp('/en/dev');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Developer panels' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Content inspector' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Design token preview' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dev' })).toHaveAttribute('href', '/en/dev');
  });

  it('keeps the developer panels off the course home', async () => {
    renderApp('/en');
    await screen.findByRole('heading', { level: 1, name: 'Your journey' });
    expect(screen.queryByRole('heading', { name: 'Design token preview' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Content inspector' })).not.toBeInTheDocument();
  });

  it('shows the lesson rows of the list on the section page too', async () => {
    renderApp('/en/python-basics', makeFixtureRepository());
    await screen.findByRole('heading', { level: 1, name: 'Python Basics' });
    const row = screen.getByRole('link', { name: /1\.01.*Setup/ });
    expect(row).toHaveTextContent('40 XP');
    expect(row).toHaveTextContent('30 min');
    expect(row).toHaveTextContent('You are here');
  });

  it('sets html lang and the document title', async () => {
    renderApp('/uk/settings');
    await screen.findByRole('heading', { level: 1, name: 'Налаштування' });
    expect(document.documentElement.lang).toBe('uk');
    expect(document.title).toBe('Налаштування · Python Journey');
  });
});
