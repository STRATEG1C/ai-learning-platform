import { useTranslation } from 'react-i18next';
import type { LessonProgress } from './hooks';
import styles from './StatusBadge.module.css';

/** "In progress · 2/3" or "Completed". Nothing for a lesson that is still new. */
export function StatusBadge({ progress }: { progress: LessonProgress }) {
  const { t } = useTranslation();
  if (progress.status === 'new') return null;
  const label =
    progress.status === 'completed'
      ? t('status.completed')
      : t('status.inProgressScore', {
          correct: progress.quiz?.correct ?? 0,
          total: progress.quiz?.total ?? 0,
        });
  return (
    <span className={styles.badge} data-status={progress.status}>
      {label}
    </span>
  );
}
