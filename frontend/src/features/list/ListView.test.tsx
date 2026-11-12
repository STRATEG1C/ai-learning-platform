import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';

const repository = () => makeFixtureRepository({ withBoss: true });
const perfect = { correct: 3, total: 3 };

async function openList() {
  const view = renderApp('/en?view=list', repository());
  await screen.findByRole('heading', { level: 2, name: 'All lessons' });
  return view;
}

const toggle = (title: string) =>
  screen.getByRole('button', { name: new RegExp(`^\\d+\\s*${title}`) });
const rowLinks = () =>
  within(screen.getByRole('region', { name: 'All lessons' }))
    .queryAllByRole('link')
    .filter((a) => /^\/en\/[^/]+\/[^/]+$/.test(a.getAttribute('href') ?? ''));

describe('ListView', () => {
  it('names a section toggle with its visible number, title and count in order (WCAG 2.5.3)', async () => {
    await openList();
    const button = toggle('Python Basics');
    expect(button).not.toHaveAttribute('aria-label');
    expect(button).not.toHaveAttribute('aria-labelledby');
    expect(button).toHaveAccessibleName(/^1\s*Python Basics.+\d+ \/ \d+\s*lessons completed$/);
  });

  it('opens only the section with the current lesson by default', async () => {
    seedProgress({ quiz: { '1.01': perfect, '1.02': perfect } });
    await openList();
    expect(toggle('Python Basics')).toHaveAttribute('aria-expanded', 'false');
    expect(toggle('MySQL Basics')).toHaveAttribute('aria-expanded', 'true');
    expect(rowLinks().map((a) => a.getAttribute('href'))).toEqual([
      '/en/mysql-basics/intro',
      '/en/mysql-basics/boss',
    ]);
  });

  it('opens the first section on a fresh start', async () => {
    await openList();
    expect(toggle('Python Basics')).toHaveAttribute('aria-expanded', 'true');
    expect(toggle('MySQL Basics')).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens the first section when everything is done', async () => {
    seedProgress({
      quiz: { '1.01': perfect, '1.02': perfect, '2.01': perfect },
      bosses: { '2.B': true },
    });
    await openList();
    expect(toggle('Python Basics')).toHaveAttribute('aria-expanded', 'true');
    expect(toggle('MySQL Basics')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('You are here')).not.toBeInTheDocument();
  });

  it('toggles a section, connects the button to its panel and saves the state', async () => {
    const user = userEvent.setup();
    await openList();
    const button = toggle('MySQL Basics');
    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const panel = document.getElementById(button.getAttribute('aria-controls') ?? '');
    expect(panel).toBeVisible();
    expect(
      within(panel as HTMLElement).getByRole('link', { name: 'Open section page' }),
    ).toHaveAttribute('href', '/en/mysql-basics');
    expect(useSettingsStore.getState().expandedSections).toEqual(['python-basics', 'mysql-basics']);

    await user.click(toggle('Python Basics'));
    expect(toggle('Python Basics')).toHaveAttribute('aria-expanded', 'false');
    expect(useSettingsStore.getState().expandedSections).toEqual(['mysql-basics']);
  });

  it('restores the saved open sections', async () => {
    useSettingsStore.setState({ expandedSections: ['mysql-basics'] });
    await openList();
    expect(toggle('Python Basics')).toHaveAttribute('aria-expanded', 'false');
    expect(toggle('MySQL Basics')).toHaveAttribute('aria-expanded', 'true');
  });

  it('expands and collapses all, and disables a button that would do nothing', async () => {
    const user = userEvent.setup();
    await openList();
    const expandAll = screen.getByRole('button', { name: 'Expand all' });
    const collapseAll = screen.getByRole('button', { name: 'Collapse all' });
    expect(expandAll).toBeEnabled();
    expect(collapseAll).toBeEnabled();

    await user.click(expandAll);
    expect(toggle('MySQL Basics')).toHaveAttribute('aria-expanded', 'true');
    expect(expandAll).toBeDisabled();
    expect(collapseAll).toBeEnabled();

    await user.click(collapseAll);
    expect(toggle('Python Basics')).toHaveAttribute('aria-expanded', 'false');
    expect(toggle('MySQL Basics')).toHaveAttribute('aria-expanded', 'false');
    expect(collapseAll).toBeDisabled();
    expect(expandAll).toBeEnabled();
    expect(useSettingsStore.getState().expandedSections).toEqual([]);
  });

  it('shows section progress next to the title', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    await openList();
    const button = toggle('Python Basics');
    expect(button).toHaveTextContent('1 / 2');
    expect(button).toHaveAccessibleName(/1 \/ 2\s*lessons completed$/);
  });

  it('marks exactly one lesson as "You are here"', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    const user = userEvent.setup();
    await openList();
    await user.click(screen.getByRole('button', { name: 'Expand all' }));
    const here = screen.getAllByText('You are here');
    expect(here).toHaveLength(1);
    expect(here[0]?.closest('a')).toHaveAttribute('href', '/en/python-basics/variables');
  });

  describe('filter', () => {
    const seed = () => seedProgress({ quiz: { '1.01': perfect, '1.02': perfect } });

    it('hides completed rows and shows "All done" for a finished section', async () => {
      seed();
      const user = userEvent.setup();
      await openList();
      await user.click(screen.getByRole('button', { name: 'Expand all' }));
      expect(rowLinks()).toHaveLength(4);

      await user.click(screen.getByRole('radio', { name: 'Not completed' }));
      expect(useSettingsStore.getState().listFilter).toBe('open');
      expect(rowLinks().map((a) => a.getAttribute('href'))).toEqual([
        '/en/mysql-basics/intro',
        '/en/mysql-basics/boss',
      ]);
      // The finished section keeps its header and shows one line instead of rows.
      expect(toggle('Python Basics')).toBeVisible();
      expect(screen.getAllByText('✓ All done in this section')).toHaveLength(1);
    });

    it('announces how many lessons are shown', async () => {
      seed();
      const user = userEvent.setup();
      await openList();
      expect(screen.getByText('Showing 4 lessons')).toHaveAttribute('role', 'status');
      await user.click(screen.getByRole('radio', { name: 'Not completed' }));
      expect(screen.getByText('Showing 2 lessons')).toBeInTheDocument();
    });

    it('still expands and collapses with the filter on', async () => {
      seed();
      const user = userEvent.setup();
      useSettingsStore.setState({ listFilter: 'open' });
      await openList();
      await user.click(screen.getByRole('button', { name: 'Collapse all' }));
      expect(toggle('MySQL Basics')).toHaveAttribute('aria-expanded', 'false');
      await user.click(screen.getByRole('button', { name: 'Expand all' }));
      expect(toggle('Python Basics')).toHaveAttribute('aria-expanded', 'true');
    });

    it('restores the saved filter', async () => {
      useSettingsStore.setState({ listFilter: 'open' });
      await openList();
      expect(screen.getByRole('radio', { name: 'Not completed' })).toBeChecked();
    });
  });

  describe('scrolling to the current lesson', () => {
    it('scrolls it into view when it is outside the viewport, without moving focus', async () => {
      const scroll = vi.fn();
      Element.prototype.scrollIntoView = scroll;
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
        top: 5000,
        bottom: 5050,
      } as DOMRect);
      await openList();
      expect(scroll).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' });
      expect(document.body).toHaveFocus();
      vi.restoreAllMocks();
    });

    it('does not scroll when the row is already visible', async () => {
      const scroll = vi.fn();
      Element.prototype.scrollIntoView = scroll;
      await openList();
      expect(scroll).not.toHaveBeenCalled();
    });
  });
});
