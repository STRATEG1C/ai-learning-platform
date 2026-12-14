import { useLocation } from 'react-router';
import { useCatalog } from '@/data/hooks';
import type { Course } from '@/domain/types';
import { useCourseLocks } from '@/features/progress/hooks';

/**
 * The open course in the URL (`/:lang/:courseId/...`), or null on every other page and for a
 * locked course. The sidebar is outside the page routes, so it reads the path itself.
 */
export function useOpenCourse(): Course | null {
  const { pathname } = useLocation();
  const { courses } = useCatalog();
  const locks = useCourseLocks();
  const segment = pathname.split('/')[2];
  const course = courses.find((c) => c.id === segment && c.status === 'available');
  return course && locks.get(course.id)?.length === 0 ? course : null;
}
