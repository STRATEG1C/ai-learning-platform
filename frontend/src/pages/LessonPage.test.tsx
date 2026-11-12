import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp } from '@/test/renderWithProviders';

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
      ['Course', '/en'],
      ['Python Basics', '/en/python-basics'],
    ]);
    expect(within(nav).getByText('Variables')).toHaveAttribute('aria-current', 'page');
  });

  it('links to the previous and next lesson in course order, across sections', async () => {
    renderApp('/en/python-basics/variables');
    const nav = await screen.findByRole('navigation', { name: 'Lesson navigation' });
    expect(within(nav).getByRole('link', { name: /Previous.*1\.01 Setup/ })).toHaveAttribute(
      'href',
      '/en/python-basics/setup',
    );
    // 1.02 is the last lesson of its section: Next goes to the first lesson of section 2.
    expect(within(nav).getByRole('link', { name: /Next.*2\.01 Intro/ })).toHaveAttribute(
      'href',
      '/en/mysql-basics/intro',
    );
  });

  it('goes back across a section boundary too', async () => {
    renderApp('/en/mysql-basics/intro');
    const nav = await screen.findByRole('navigation', { name: 'Lesson navigation' });
    expect(within(nav).getByRole('link', { name: /Previous.*1\.02 Variables/ })).toHaveAttribute(
      'href',
      '/en/python-basics/variables',
    );
    expect(within(nav).queryByRole('link', { name: /Next/ })).not.toBeInTheDocument();
  });

  it('has no Previous link on the first lesson', async () => {
    renderApp('/en/python-basics/setup');
    const nav = await screen.findByRole('navigation', { name: 'Lesson navigation' });
    expect(within(nav).queryByRole('link', { name: /Previous/ })).not.toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: /Next.*1\.02 Variables/ })).toBeInTheDocument();
  });

  it('marks a boss level with the "Boss" label', async () => {
    renderApp('/en/mysql-basics/boss', makeFixtureRepository({ withBoss: true }));
    await screen.findByRole('heading', { level: 1, name: 'Schema boss' });
    expect(screen.getByText('Boss')).toBeInTheDocument();
    expect(screen.getByText('2.B')).toBeInTheDocument();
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
    expect(document.title).toBe('Setup · Python Journey');
  });

  it('marks English fallback text with lang="en" on a Ukrainian page', async () => {
    renderApp('/uk/python-basics/variables');
    expect(await screen.findByRole('heading', { level: 1, name: 'Variables' })).toBeVisible();
    expect(screen.getByText('Variables body EN').closest('article')).toHaveAttribute('lang', 'en');
  });

  it('scrolls to the heading named by the URL hash', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    renderApp('/en/python-basics/setup#details', makeFixtureRepository({ setupBody: BODY }));
    await screen.findByText('world');
    expect(scrollIntoView).toHaveBeenCalled();
    expect(scrollIntoView.mock.contexts[0]).toHaveProperty('id', 'details');
  });
});
