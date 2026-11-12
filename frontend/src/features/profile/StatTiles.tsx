import { useTranslation } from 'react-i18next';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import type { ProfileSummary } from '@/domain/profile';
import styles from './StatTiles.module.css';

/** Four numbers about the learner's progress, as a description list. */
export function StatTiles({ summary }: { summary: ProfileSummary }) {
  const { t } = useTranslation();
  const ratio = (done: number, total: number) => t('profile.stats.ratio', { done, total });
  return (
    <dl className={styles.stats}>
      <Tile label={t('profile.stats.lessons')}>
        {ratio(summary.lessons.completed, summary.lessons.total)}
      </Tile>
      <Tile label={t('profile.stats.quizzes')}>
        {ratio(summary.quizzes.passed, summary.quizzes.total)}
      </Tile>
      <Tile label={t('profile.stats.average')}>
        {summary.averageScore === null ? (
          <>
            <span aria-hidden="true">—</span>
            <VisuallyHidden>{t('profile.stats.noAttempts')}</VisuallyHidden>
          </>
        ) : (
          t('profile.stats.percent', { percent: summary.averageScore })
        )}
      </Tile>
      <Tile label={t('profile.stats.bosses')}>
        {ratio(summary.bosses.completed, summary.bosses.total)}
      </Tile>
    </dl>
  );
}

function Tile({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className={styles.tile}>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{children}</dd>
    </div>
  );
}
