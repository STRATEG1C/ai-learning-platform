import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';

const BODY = `## 🎯 Goal

Hello **world**.

## 📖 Explanation

### Details

:::tip
A tip.
:::

## ❓ Quiz

\`\`\`quiz
- question: Q one
  options: ["a", "b"]
  answer: 1
\`\`\`
`;

describe('LessonPage', () => {
  it('shows breadcrumbs with the current page last', async () => {
    renderApp('/en/python-basics/variables');
    const nav = await screen.findByRole('navigation', { name: 'Breadcrumbs' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['World map', '/en'],
      ['Python Basics', '/en/python-basics'],
    ]);
    expect(within(nav).getByText('Variables')).toHaveAttribute('aria-current', 'page');
  });

  it('links to the previous lesson and stops at the end of the course', async () => {
    seedProgress({ quiz: { '1.01': { correct: 3, total: 3 } } });
    renderApp('/en/python-basics/variables');
    const nav = await screen.findByRole('navigation', { name: 'Lesson navigation' });
    expect(within(nav).getByRole('link', { name: /Previous.*1\.01 Setup/ })).toHaveAttribute(
      'href',
      '/en/python-basics/setup',
    );
    // 1.02 is the last lesson of its course: there is no Next into course 2.
    expect(within(nav).queryByRole('link', { name: /Next/ })).not.toBeInTheDocument();
  });

  it('does not go back into the previous course', async () => {
    renderApp('/en/mysql-basics/intro');
    const nav = await screen.findByRole('navigation', { name: 'Lesson navigation' });
    expect(within(nav).queryByRole('link', { name: /Previous/ })).not.toBeInTheDocument();
  });

  it('has no Previous link on the first lesson', async () => {
    renderApp('/en/python-basics/setup');
    const nav = await screen.findByRole('navigation', { name: 'Lesson navigation' });
    expect(within(nav).queryByRole('link', { name: /Previous/ })).not.toBeInTheDocument();
    expect(within(nav).queryByRole('link', { name: /Next/ })).not.toBeInTheDocument();
    expect(
      within(nav)
        .getByText(/Variables/)
        .closest('[aria-disabled="true"]'),
    ).toHaveTextContent('Locked');
  });

  it('links to Next once the lesson is completed', async () => {
    seedProgress({ quiz: { '1.01': { correct: 3, total: 3 } } });
    renderApp('/en/python-basics/setup');
    const nav = await screen.findByRole('navigation', { name: 'Lesson navigation' });
    expect(within(nav).getByRole('link', { name: /Next.*1\.02 Variables/ })).toBeInTheDocument();
  });

  it('links to Next and opens it after any result, even with no right answers', async () => {
    seedProgress({ quiz: { '1.01': { correct: 0, total: 3 } } });
    renderApp('/en/python-basics/setup');
    const nav = await screen.findByRole('navigation', { name: 'Lesson navigation' });
    expect(within(nav).getByRole('link', { name: /Next.*1\.02 Variables/ })).toBeInTheDocument();
  });

  it('shows what to complete first instead of a locked lesson', async () => {
    renderApp('/en/python-basics/variables');
    expect(await screen.findByRole('heading', { level: 1, name: 'Variables' })).toBeVisible();
    const notice = screen.getByRole('region', { name: /locked/i });
    expect(notice).toHaveTextContent(
      'Take the quiz in 1.01 Setup to open it. Any score is enough.',
    );
    expect(within(notice).getByRole('link', { name: 'Go to 1.01 Setup' })).toHaveAttribute(
      'href',
      '/en/python-basics/setup',
    );
    expect(screen.queryByText(/Variables body EN/)).not.toBeInTheDocument();
  });

  it('marks a boss level with the "Boss" label', async () => {
    renderApp('/en/mysql-basics/boss', makeFixtureRepository({ withBoss: true }));
    await screen.findByRole('heading', { level: 1, name: 'Schema boss' });
    expect(within(screen.getByRole('main')).getByText('Boss')).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByText('2.B')).toBeInTheDocument();
  });

  it('does not show the Boss label on a normal lesson', async () => {
    renderApp('/en/python-basics/setup');
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    expect(screen.queryByText('Boss')).not.toBeInTheDocument();
  });

  it('renders the body, a table of contents and the quiz', async () => {
    renderApp('/en/python-basics/setup', makeFixtureRepository({ setupBody: BODY }));
    expect(await screen.findByText('world')).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'Tip' })).toBeInTheDocument();
    const toc = await screen.findByRole('navigation', { name: 'On this page' });
    expect(
      within(toc)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['🎯 Goal', '📖 Explanation', 'Details', '❓ Quiz']);
    expect(screen.getByRole('group', { name: 'Q one' })).toBeInTheDocument();
  });

  it('sets the tab title', async () => {
    renderApp('/en/python-basics/setup');
    await screen.findByRole('heading', { level: 1, name: 'Setup' });
    expect(document.title).toBe('Setup · Engineer Journey');
  });

  it('marks English fallback text with lang="en" on a Ukrainian page', async () => {
    seedProgress({ quiz: { '1.01': { correct: 3, total: 3 } } });
    renderApp('/uk/python-basics/variables');
    expect(await screen.findByRole('heading', { level: 1, name: 'Variables' })).toBeVisible();
    expect(screen.getByText('Variables body EN').closest('article')).toHaveAttribute('lang', 'en');
  });

  it('scrolls to the heading named by the URL hash', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    renderApp('/en/python-basics/setup#details', makeFixtureRepository({ setupBody: BODY }));
    await screen.findByText('world');
    await waitFor(() =>
      expect(scrollIntoView.mock.contexts.some((el) => (el as Element).id === 'details')).toBe(
        true,
      ),
    );
  });
});
