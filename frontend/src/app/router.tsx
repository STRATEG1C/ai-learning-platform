import { createBrowserRouter, type RouteObject } from 'react-router';
import { LocaleLayout } from '@/app/LocaleLayout';
import { Loader } from '@/app/Loader';
import { PageOutlet } from '@/app/PageOutlet';
import { RootRedirect } from '@/app/RootRedirect';
import { RouteError } from '@/app/RouteError';
import { NotFoundPage } from '@/pages/NotFoundPage';

/** Page components are lazy-loaded; each one gets its own chunk. */
export const routes: RouteObject[] = [
  { path: '/', element: <RootRedirect />, HydrateFallback: Loader },
  {
    path: '/:lang',
    element: <LocaleLayout />,
    HydrateFallback: Loader,
    children: [
      {
        // Pathless layout: errors and loading render inside the app shell.
        element: <PageOutlet />,
        errorElement: <RouteError />,
        children: [
          {
            index: true,
            lazy: async () => ({
              Component: (await import('@/pages/CourseHomePage')).CourseHomePage,
            }),
          },
          {
            path: 'profile',
            lazy: async () => ({ Component: (await import('@/pages/ProfilePage')).ProfilePage }),
          },
          {
            path: 'settings',
            lazy: async () => ({ Component: (await import('@/pages/SettingsPage')).SettingsPage }),
          },
          // Developer panels exist only in development builds.
          ...(import.meta.env.DEV
            ? [
                {
                  path: 'dev',
                  lazy: async () => ({ Component: (await import('@/pages/DevPage')).DevPage }),
                },
              ]
            : []),
          {
            path: ':sectionId',
            lazy: async () => ({ Component: (await import('@/pages/SectionPage')).SectionPage }),
          },
          {
            path: ':sectionId/:lessonSlug',
            lazy: async () => ({ Component: (await import('@/pages/LessonPage')).LessonPage }),
          },
          {
            path: '*',
            Component: NotFoundPage,
          },
        ],
      },
    ],
  },
  // Safety net: `/:lang` normally catches every path first.
  {
    path: '*',
    Component: NotFoundPage,
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
