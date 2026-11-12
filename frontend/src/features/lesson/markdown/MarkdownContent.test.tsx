import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { i18n } from '@/i18n';
import { renderWithProviders } from '@/test/renderWithProviders';
import { MarkdownContent } from './MarkdownContent';

function renderMarkdown(body: string, lang?: 'en' | 'uk') {
  return renderWithProviders(<MarkdownContent body={body} lang={lang} />);
}

describe('MarkdownContent', () => {
  it('never renders raw HTML', async () => {
    renderMarkdown(
      'Hello <script>window.hacked = 1</script> <b>bold</b>\n\n<div id="evil">x</div>',
    );
    expect(await screen.findByText(/Hello/)).toBeInTheDocument();
    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('b')).toBeNull();
    expect(document.getElementById('evil')).toBeNull();
  });

  it('renders a tip as an aside named by its translated title', async () => {
    renderMarkdown(':::tip\nUse **f-strings**.\n:::');
    const tip = await screen.findByRole('complementary', { name: 'Tip' });
    expect(tip).toHaveAttribute('data-callout', 'tip');
    expect(within(tip).getByText('f-strings')).toBeInTheDocument();
  });

  it.each([
    ['warning', 'Watch out'],
    ['note', 'Note'],
  ])('renders %s with the title "%s"', async (kind, title) => {
    renderMarkdown(`:::${kind}\nBody\n:::`);
    expect(await screen.findByRole('complementary', { name: title })).toBeInTheDocument();
  });

  it('shows the callout titles in Ukrainian', async () => {
    await i18n.changeLanguage('uk');
    renderMarkdown(':::tip\nТекст\n:::');
    expect(await screen.findByRole('complementary', { name: 'Порада' })).toBeInTheDocument();
  });

  it('renders a solution collapsed and opens it on click', async () => {
    const user = userEvent.setup();
    renderMarkdown(':::solution\n```python\nprint("hi")\n```\n:::');
    const toggle = await screen.findByText('Show solution');
    const details = toggle.closest('details');
    expect(details).not.toBeNull();
    expect(details).not.toHaveAttribute('open');
    await user.click(toggle);
    expect(details).toHaveAttribute('open');
    expect(screen.getByText('Hide solution')).toBeInTheDocument();
    // The code inside is a normal code block.
    expect(
      within(details as HTMLElement).getByRole('button', { name: 'Copy' }),
    ).toBeInTheDocument();
  });

  it('shows an unknown directive as plain content and keeps prose that looks like a directive', async () => {
    renderMarkdown(':::mystery\nInside\n:::\n\nMeet at 10:30, use key:value and see::this.');
    expect(await screen.findByText('Inside')).toBeInTheDocument();
    expect(screen.getByText('Meet at 10:30, use key:value and see::this.')).toBeInTheDocument();
  });

  it('renders a quiz block as the quiz, not as code', async () => {
    renderMarkdown('```quiz\n- question: Pick one\n  options: [a, b]\n  answer: 0\n```');
    expect(await screen.findByRole('group', { name: 'Pick one' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy' })).not.toBeInTheDocument();
  });

  it('opens external links in a new tab with a hidden notice', async () => {
    renderMarkdown('[Python](https://www.python.org) and [inside](#goal)');
    const external = await screen.findByRole('link', { name: /Python/ });
    expect(external).toHaveAttribute('target', '_blank');
    expect(external).toHaveAttribute('rel', 'noopener noreferrer');
    expect(external).toHaveTextContent('(opens in a new tab)');
    const internal = screen.getByRole('link', { name: 'inside' });
    expect(internal).not.toHaveAttribute('target');
    expect(internal).not.toHaveTextContent('opens in a new tab');
  });

  it('gives h2 and h3 ids and an anchor link (Cyrillic too)', async () => {
    renderMarkdown('## 🎯 Goal\n\n### f-strings & format()\n\n## 📖 Пояснення\n\n## 🎯 Goal');
    const goal = await screen.findAllByRole('heading', { level: 2, name: '🎯 Goal' });
    expect(goal.map((h) => h.id)).toEqual(['goal', 'goal-2']);
    expect(screen.getByRole('heading', { level: 3 })).toHaveAttribute('id', 'f-strings-format');
    expect(screen.getByRole('heading', { name: '📖 Пояснення' })).toHaveAttribute(
      'id',
      'пояснення',
    );
    const anchors = screen.getAllByRole('link', { name: 'Link to this section' });
    expect(anchors[0]).toHaveAttribute('href', '#goal');
  });

  it('marks fallback text with a lang attribute', async () => {
    const { container } = renderMarkdown('Hello', 'en');
    await screen.findByText('Hello');
    expect(container.querySelector('article')).toHaveAttribute('lang', 'en');
  });

  it('wraps tables so they scroll inside themselves', async () => {
    renderMarkdown('| a | b |\n|---|---|\n| 1 | 2 |');
    const table = await screen.findByRole('table');
    expect(table.parentElement?.tagName).toBe('DIV');
  });

  it('lazy-loads images', async () => {
    renderMarkdown('![A cat](cat.png)');
    expect(await screen.findByRole('img', { name: 'A cat' })).toHaveAttribute('loading', 'lazy');
  });

  it('highlights code and keeps a language label', async () => {
    const { container } = renderMarkdown('```python\nprint("hi")\n```\n\n```text\nplain\n```');
    expect(await screen.findByText('Python')).toBeInTheDocument();
    expect(container.querySelector('.hljs-string')).not.toBeNull();
    expect(screen.getByText('Text')).toBeInTheDocument();
  });

  it('does not apply Markdown list styles inside the quiz', async () => {
    const { container } = renderMarkdown(
      '1. one\n2. two\n\n```quiz\n- question: Pick\n  options: [a, b]\n  answer: 0\n```',
    );
    await screen.findByRole('group', { name: 'Pick' });
    const quiz = container.querySelector('section[aria-label="Quiz"]');
    const dots = quiz?.querySelector('ol');
    expect(dots).not.toBeNull();
    expect(dots?.classList.contains('orderedList')).toBe(false);
    // The Markdown list outside the quiz does get the prose class.
    const prose = Array.from(container.querySelectorAll('ol')).find((ol) => !quiz?.contains(ol));
    expect(prose?.classList.contains('orderedList')).toBe(true);
  });
});
