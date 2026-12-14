import { useTranslation } from 'react-i18next';
import { useContentLocale } from '@/data/hooks';
import type { Course } from '@/domain/types';
import { formatList } from '@/lib/formatList';

/** "Complete Python Basics first", or null when nothing is missing. */
export function useLockNote(missing: Course[]): string | null {
  const { t } = useTranslation();
  const locale = useContentLocale();
  if (missing.length === 0) return null;
  const courses = formatList(
    missing.map((c) => c.title),
    locale,
  );
  return t('sidebar.locked', { courses });
}
