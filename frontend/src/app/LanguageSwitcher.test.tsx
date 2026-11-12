import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { renderApp } from '@/test/renderWithProviders';

describe('LanguageSwitcher', () => {
  it('navigates to the new language and shows translated text', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/en/settings');
    await screen.findByRole('heading', { level: 1, name: 'Settings' });

    // The settings page has its own language select, so use the one in the header.
    const header = within(screen.getByRole('banner'));
    // The XP chip and the settings page wait for the new language's course, so the navigation
    // suspends. Wrapping it in act() lets React retry once that content has loaded.
    await act(async () => {
      await user.selectOptions(header.getByRole('combobox', { name: 'Language' }), 'uk');
    });

    expect(router.state.location.pathname).toBe('/uk/settings');
    expect(await screen.findByRole('heading', { level: 1, name: 'Налаштування' })).toBeVisible();
    expect(within(screen.getByRole('banner')).getByRole('combobox', { name: 'Мова' })).toHaveValue(
      'uk',
    );
    expect(useSettingsStore.getState().locale).toBe('uk');
  });
});
