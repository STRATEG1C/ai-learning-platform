import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp } from '@/test/renderWithProviders';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Fails while `state.failing` is true (React may retry a failed render by itself). */
function flaky(message: string) {
  const repository = makeFixtureRepository();
  const original = repository.getLesson.bind(repository);
  const state = { failing: true };
  const getLesson = vi.fn<typeof original>((...args) =>
    state.failing ? Promise.reject(new Error(message)) : original(...args),
  );
  return { repository: { ...repository, getLesson }, state, getLesson };
}

describe('RouteError', () => {
  it('Try again renders the route again and shows the lesson', async () => {
    const user = userEvent.setup();
    const { repository, state, getLesson } = flaky('network blip');
    renderApp('/en/python-basics/setup', repository);
    expect(await screen.findByRole('heading', { name: 'Something went wrong' })).toBeVisible();
    state.failing = false;
    const callsBefore = getLesson.mock.calls.length;

    // The page suspends while it loads again, so the click goes inside an awaited act().
    await act(async () => {
      await user.click(screen.getByRole('button', { name: 'Try again' }));
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Setup' })).toBeVisible();
    expect(getLesson.mock.calls.length).toBeGreaterThan(callsBefore);
  });

  it('reloads the page once for a stale code chunk', async () => {
    const user = userEvent.setup();
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    const alwaysStale = {
      ...makeFixtureRepository(),
      getLesson: () => Promise.reject(new Error('Failed to fetch dynamically imported module: x')),
    };
    renderApp('/en/python-basics/setup', alwaysStale);
    await screen.findByRole('heading', { name: 'Something went wrong' });

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(reload).toHaveBeenCalledTimes(1);

    // The guard is set: a second click only re-renders, it never reloads again.
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('still shows the 404 page for unknown content, without Try again', async () => {
    renderApp('/en/python-basics/nope');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'You wandered off the map' }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });
});
