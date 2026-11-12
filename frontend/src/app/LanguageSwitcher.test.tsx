import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { renderApp } from '@/test/renderWithProviders';

describe('LanguageSwitcher', () => {
  it('navigates to the new language and shows translated text', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/en/settings');
    await screen.findByRole('heading', { level: 1, name: 'Settings' });

    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'uk');

    expect(router.state.location.pathname).toBe('/uk/settings');
    expect(await screen.findByRole('heading', { level: 1, name: 'Налаштування' })).toBeVisible();
    expect(screen.getByRole('combobox', { name: 'Мова' })).toHaveValue('uk');
    expect(useSettingsStore.getState().locale).toBe('uk');
  });
});
