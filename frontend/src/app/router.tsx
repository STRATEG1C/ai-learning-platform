import { createBrowserRouter, type RouteObject } from 'react-router';
import { LocaleLayout } from '@/app/LocaleLayout';
import { Loader } from '@/app/Loader';
import { RootRedirect } from '@/app/RootRedirect';

/** Page components are lazy-loaded; each one gets its own chunk. */
export const routes: RouteObject[] = [
  { path: '/', element: <RootRedirect />, HydrateFallback: Loader },
  {
    path: '/:lang',
    element: <LocaleLayout />,
    HydrateFallback: Loader,
    children: [
      {
        index: true,
        lazy: async () => ({ Component: (await import('@/pages/CourseHomePage')).CourseHomePage }),
      },
      {
        path: 'profile',
        lazy: async () => ({ Component: (await import('@/pages/ProfilePage')).ProfilePage }),
      },
      {
        path: 'settings',
        lazy: async () => ({ Component: (await import('@/pages/SettingsPage')).SettingsPage }),
      },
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
        lazy: async () => ({ Component: (await import('@/pages/NotFoundPage')).NotFoundPage }),
      },
    ],
  },
  // Safety net: `/:lang` normally catches every path first.
  {
    path: '*',
    lazy: async () => ({ Component: (await import('@/pages/NotFoundPage')).NotFoundPage }),
  },
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
