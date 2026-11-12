import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { renderApp } from '@/test/renderWithProviders';

describe('ThemeSwitcher', () => {
  it('applies and saves the chosen theme', async () => {
    const user = userEvent.setup();
    renderApp('/en');
    await screen.findByRole('heading', { level: 1 });

    await user.click(screen.getByRole('radio', { name: 'Dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(useSettingsStore.getState().theme).toBe('dark');
    expect(JSON.parse(localStorage.getItem('pj-settings') ?? '{}').state.theme).toBe('dark');

    await user.click(screen.getByRole('radio', { name: 'System' }));
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(useSettingsStore.getState().theme).toBe('system');
  });
});
