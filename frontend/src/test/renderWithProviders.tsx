import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { AppProviders } from '@/app/AppProviders';
import { routes } from '@/app/router';
import type { ContentRepository } from '@/data/contentRepository';
import { makeFixtureRepository } from '@/test/fixtureContent';

/** Renders the real route table in a memory router, e.g. renderApp('/uk/profile'). */
export function renderApp(
  initialPath: string,
  contentRepository: ContentRepository = makeFixtureRepository(),
) {
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] });
  const result = render(
    <AppProviders contentRepository={contentRepository}>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return { router, ...result };
}

/** Renders a single element inside providers and a router (any path). */
export function renderWithProviders(
  ui: ReactElement,
  initialPath = '/en',
  contentRepository: ContentRepository = makeFixtureRepository(),
) {
  const router = createMemoryRouter([{ path: '*', element: ui }], {
    initialEntries: [initialPath],
  });
  return {
    router,
    ...render(
      <AppProviders contentRepository={contentRepository}>
        <RouterProvider router={router} />
      </AppProviders>,
    ),
  };
}
