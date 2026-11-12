import { Suspense } from 'react';
import { Outlet } from 'react-router';
import { Loader } from '@/app/Loader';

/** Pathless layout element: shows the loader while a page waits for content. */
export function PageOutlet() {
  return (
    <Suspense fallback={<Loader />}>
      <Outlet />
    </Suspense>
  );
}
