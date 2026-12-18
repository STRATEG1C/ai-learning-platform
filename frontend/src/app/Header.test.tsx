import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderApp } from '@/test/renderWithProviders';
import { setViewportWidth } from '@/test/matchMedia';

const PHONE = 375;
const DESKTOP = 1024;

async function openApp(width: number, path = '/en/settings') {
  setViewportWidth(width);
  const view = renderApp(path);
  await screen.findByRole('heading', { level: 1 });
  return view;
}

const menuButton = () => screen.getByRole('button', { name: /^(Menu|Close menu)$/ });
const header = () => within(screen.getByRole('banner'));

describe('Header on a phone', () => {
  it('shows one row with a menu button and no inline nav', async () => {
    await openApp(PHONE);
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton()).toHaveAccessibleName('Menu');
    expect(header().queryByRole('link', { name: 'Profile' })).not.toBeInTheDocument();
    expect(header().queryByRole('combobox')).not.toBeInTheDocument();
    // The logo keeps its full name, and the XP chip is still there.
    expect(header().getByRole('link', { name: 'Engineer Journey' })).toBeInTheDocument();
    expect(await header().findByRole('link', { name: /Lv 1\./ })).toBeInTheDocument();
  });

  it('opens the menu and focuses the first link', async () => {
    const user = userEvent.setup();
    await openApp(PHONE);
    await user.click(menuButton());
    expect(menuButton()).toHaveAttribute('aria-expanded', 'true');
    expect(menuButton()).toHaveAccessibleName('Close menu');
    const menu = document.getElementById(menuButton().getAttribute('aria-controls') ?? '');
    expect(menu).toBeVisible();
    expect(header().getByRole('link', { name: 'Profile' })).toHaveFocus();
    expect(header().getByRole('link', { name: 'Settings' })).toBeVisible();
    expect(header().getAllByRole('combobox')).toHaveLength(1);
    expect(header().getByRole('radiogroup', { name: 'Theme' })).toBeVisible();
  });

  it('closes on Escape and returns focus to the button', async () => {
    const user = userEvent.setup();
    await openApp(PHONE);
    await user.click(menuButton());
    await user.keyboard('{Escape}');
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(menuButton()).toHaveFocus();
    expect(header().queryByRole('link', { name: 'Profile' })).not.toBeInTheDocument();
  });

  it('closes on a click outside, but not on a click inside', async () => {
    const user = userEvent.setup();
    await openApp(PHONE);
    await user.click(menuButton());
    await user.click(header().getByRole('radio', { name: 'Dark' }));
    expect(menuButton()).toHaveAttribute('aria-expanded', 'true');
    await user.click(screen.getByRole('main'));
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when the route changes', async () => {
    const user = userEvent.setup();
    const { router } = await openApp(PHONE);
    await user.click(menuButton());
    await user.click(header().getByRole('link', { name: 'Profile' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/en/profile'));
    await waitFor(() => expect(menuButton()).toHaveAttribute('aria-expanded', 'false'));
  });

  it('closes when the screen grows to desktop width', async () => {
    const user = userEvent.setup();
    await openApp(PHONE);
    await user.click(menuButton());
    act(() => setViewportWidth(DESKTOP));
    expect(screen.queryByRole('button', { name: /^(Menu|Close menu)$/ })).not.toBeInTheDocument();
    expect(header().getByRole('link', { name: 'Profile' })).toBeVisible();
  });
});

describe('Header on a wide screen', () => {
  it('shows the inline nav and no menu button', async () => {
    await openApp(DESKTOP);
    expect(screen.queryByRole('button', { name: /^(Menu|Close menu)$/ })).not.toBeInTheDocument();
    expect(header().getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    expect(header().getByRole('link', { name: 'Profile' })).toBeVisible();
  });

  it('switches at 768px', async () => {
    await openApp(767);
    expect(menuButton()).toBeInTheDocument();
    act(() => setViewportWidth(768));
    expect(screen.queryByRole('button', { name: /^(Menu|Close menu)$/ })).not.toBeInTheDocument();
  });

  it.each([PHONE, DESKTOP])('has exactly one language select at %ipx', async (width) => {
    const user = userEvent.setup();
    await openApp(width);
    if (width === PHONE) await user.click(menuButton());
    // The settings page has its own language select, so look in the header only.
    expect(header().getAllByRole('combobox', { name: 'Language' })).toHaveLength(1);
  });
});
