import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { useProgressStore } from '@/features/progress/progressStore';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { renderApp } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';

async function openSettings() {
  const view = renderApp('/en/settings');
  await screen.findByRole('heading', { level: 1, name: 'Settings' });
  return { ...view, main: within(screen.getByRole('main')) };
}

describe('SettingsPage', () => {
  it('saves the theme and the preferred view', async () => {
    const user = userEvent.setup();
    const { main } = await openSettings();
    await user.click(
      within(main.getByRole('radiogroup', { name: 'Theme' })).getByRole('radio', { name: 'Dark' }),
    );
    await user.click(
      within(main.getByRole('radiogroup', { name: 'Preferred view' })).getByRole('radio', {
        name: 'List',
      }),
    );
    expect(useSettingsStore.getState()).toMatchObject({ theme: 'dark', preferredView: 'list' });
    const saved = JSON.parse(localStorage.getItem('pj-settings') ?? '{}');
    expect(saved.state).toMatchObject({ theme: 'dark', preferredView: 'list' });
  });

  it('summarizes the progress', async () => {
    seedProgress({ quiz: { '1.01': { correct: 3, total: 3 } } });
    await openSettings();
    expect(await screen.findByText('1 of 3 lessons completed · 40 XP · level 1')).toBeVisible();
  });

  describe('reset', () => {
    const seed = () => seedProgress({ quiz: { '1.01': { correct: 3, total: 3 } } });

    it('starts on Cancel, and Cancel keeps the progress', async () => {
      seed();
      const user = userEvent.setup();
      const { main } = await openSettings();
      const trigger = await main.findByRole('button', { name: 'Reset progress' });
      await user.click(trigger);

      const dialog = await screen.findByRole('dialog', { name: 'Reset progress?' });
      expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
      expect(dialog).toHaveAccessibleDescription(/This deletes your quiz results/);

      await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
      expect(useProgressStore.getState().progress.quiz['1.01']).toBeDefined();
      expect(trigger).toHaveFocus();
    });

    it('closes with Escape and returns focus to the button', async () => {
      seed();
      const user = userEvent.setup();
      const { main } = await openSettings();
      const trigger = await main.findByRole('button', { name: 'Reset progress' });
      await user.click(trigger);
      await screen.findByRole('dialog');
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
      expect(useProgressStore.getState().progress.quiz['1.01']).toBeDefined();
    });

    it('clears progress but keeps settings, and announces it', async () => {
      seed();
      useSettingsStore.getState().setTheme('dark');
      const user = userEvent.setup();
      const { main } = await openSettings();
      await user.click(await main.findByRole('button', { name: 'Reset progress' }));
      const dialog = await screen.findByRole('dialog');
      await user.click(within(dialog).getByRole('button', { name: 'Reset progress' }));

      expect(useProgressStore.getState().progress.quiz).toEqual({});
      expect(useSettingsStore.getState().theme).toBe('dark');
      expect(screen.getByText('Progress reset')).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});
