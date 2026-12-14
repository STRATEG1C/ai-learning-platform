import { useTranslation } from 'react-i18next';
import { ProgressBar } from '@/components/ProgressBar';
import { useOverallProgress } from '@/features/progress/hooks';
import styles from './OverallProgress.module.css';

/** "12 / 80 lessons · 15%" with a bar. The percentage rounds down: 100% only when truly done. */
export function OverallProgress({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { completed, total } = useOverallProgress();
  const percent = total > 0 ? Math.floor((completed / total) * 100) : 0;
  const text = t('home.progress', { completed, count: total, percent });
  return (
    <div className={[styles.progress, className].filter(Boolean).join(' ')}>
      <p className={styles.text}>{text}</p>
      <ProgressBar value={completed} max={total} label={t('home.progressLabel')} valueText={text} />
    </div>
  );
}
