import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp } from '@/test/renderWithProviders';
import { seedProgress } from '@/test/seedProgress';

const repository = () => makeFixtureRepository({ withBoss: true });
const perfect = { correct: 3, total: 3 };

async function openHome(path = '/en') {
  const view = renderApp(path, repository());
  await screen.findByRole('heading', { level: 1, name: 'Your journey' });
  await screen.findByRole('region', { name: /Continue the course|You completed/ });
  return view;
}

const card = () => screen.getByRole('region', { name: /Continue the course|You completed/ });
const isListShown = () => screen.queryByRole('heading', { name: 'All lessons' }) !== null;
const isMapShown = () => screen.queryByText(/world map is being drawn/i) !== null;

describe('CourseHomePage progress', () => {
  it('shows the course progress, rounded down', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    await openHome();
    // 1 of 4 lessons.
    expect(screen.getByText('1 / 4 lessons · 25%')).toBeVisible();
    expect(screen.getByRole('progressbar', { name: 'Course progress' })).toHaveAttribute(
      'aria-valuenow',
      '1',
    );
  });

  it('does not show 100% before the course is finished', async () => {
    seedProgress({ quiz: { '1.01': perfect, '1.02': perfect, '2.01': perfect } });
    await openHome();
    expect(screen.getByText('3 / 4 lessons · 75%')).toBeVisible();
  });
});

describe('Continue card', () => {
  it('starts the journey on a fresh start', async () => {
    await openHome();
    const link = within(card()).getByRole('link', { name: 'Start the journey' });
    expect(link).toHaveAttribute('href', '/en/python-basics/setup');
    expect(card()).toHaveTextContent('Python Basics');
    expect(card()).toHaveTextContent('1.01');
    expect(card()).toHaveTextContent('Setup');
  });

  it('continues with the first lesson that is not completed', async () => {
    seedProgress({ quiz: { '1.01': perfect, '1.02': { correct: 2, total: 3 } } });
    await openHome();
    const link = within(card()).getByRole('link', { name: 'Continue' });
    expect(link).toHaveAttribute('href', '/en/python-basics/variables');
    expect(card()).toHaveTextContent('In progress · 2/3');
  });

  it('shows a celebration and a profile link when everything is completed', async () => {
    seedProgress({
      quiz: { '1.01': perfect, '1.02': perfect, '2.01': perfect },
      bosses: { '2.B': true },
    });
    await openHome();
    expect(card()).toHaveTextContent('You completed the whole course! 🎉');
    expect(within(card()).getByRole('link', { name: 'See your profile' })).toHaveAttribute(
      'href',
      '/en/profile',
    );
    expect(within(card()).queryByRole('link', { name: /Continue|Start/ })).not.toBeInTheDocument();
    expect(screen.getByText('4 / 4 lessons · 100%')).toBeVisible();
  });
});

describe('view switch', () => {
  it('shows the map placeholder when nothing says otherwise', async () => {
    await openHome();
    expect(isMapShown()).toBe(true);
    expect(isListShown()).toBe(false);
    expect(screen.getByRole('radio', { name: 'Map' })).toBeChecked();
    expect(screen.getByRole('radiogroup', { name: 'Course view' })).toBeVisible();
  });

  it('uses the saved preference when the URL has no view', async () => {
    useSettingsStore.setState({ preferredView: 'list' });
    await openHome();
    expect(isListShown()).toBe(true);
  });

  it('lets the URL parameter win over the preference, without saving it', async () => {
    useSettingsStore.setState({ preferredView: 'map' });
    await openHome('/en?view=list');
    expect(isListShown()).toBe(true);
    expect(useSettingsStore.getState().preferredView).toBe('map');
  });

  it('lets ?view=map win over a saved list preference', async () => {
    useSettingsStore.setState({ preferredView: 'list' });
    await openHome('/en?view=map');
    expect(isMapShown()).toBe(true);
    expect(isListShown()).toBe(false);
  });

  it('switches the view, updates the URL without a new history entry and saves it', async () => {
    const user = userEvent.setup();
    const { router } = await openHome('/en?x=1');
    const before = router.state.historyAction;
    await user.click(screen.getByRole('radio', { name: 'List' }));
    expect(isListShown()).toBe(true);
    expect(router.state.location.search).toBe('?x=1&view=list');
    expect(router.state.historyAction).toBe('REPLACE');
    expect(before).toBe('POP');
    expect(useSettingsStore.getState().preferredView).toBe('list');

    await user.click(screen.getByRole('radio', { name: 'Map' }));
    expect(isMapShown()).toBe(true);
    expect(router.state.location.search).toBe('?x=1&view=map');
    expect(useSettingsStore.getState().preferredView).toBe('map');
  });

  it('replaces an invalid view in the URL with the one shown', async () => {
    useSettingsStore.setState({ preferredView: 'list' });
    const { router } = renderApp('/en?view=grid&x=1', repository());
    await screen.findByRole('heading', { level: 2, name: 'All lessons' });
    expect(router.state.location.search).toBe('?view=list&x=1');
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('shows the list from the "Show list" button in the map placeholder', async () => {
    const user = userEvent.setup();
    const { router } = await openHome();
    await user.click(screen.getByRole('button', { name: 'Show list' }));
    expect(isListShown()).toBe(true);
    expect(router.state.location.search).toBe('?view=list');
    expect(useSettingsStore.getState().preferredView).toBe('list');
  });
});
