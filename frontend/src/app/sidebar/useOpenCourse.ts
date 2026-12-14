import { useLocation } from 'react-router';
import { useCatalog } from '@/data/hooks';
import type { Course } from '@/domain/types';

/**
 * The course in the URL (`/:lang/:courseId/...`), or null on every other page. The sidebar is
 * outside the page routes, so it reads the path itself.
 */
export function useOpenCourse(): Course | null {
  const { pathname } = useLocation();
  const { courses } = useCatalog();
  const segment = pathname.split('/')[2];
  return courses.find((c) => c.id === segment && c.status === 'available') ?? null;
}
