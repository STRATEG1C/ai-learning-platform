import { useTranslation } from 'react-i18next';
import { ProgressLine } from '@/components/ProgressLine';
import { useOverallProgress } from '@/features/progress/hooks';

/** "12 / 80 lessons · 15%" with a bar. The percentage rounds down: 100% only when truly done. */
export function OverallProgress() {
  const { t } = useTranslation();
  const { completed, total } = useOverallProgress();
  const percent = total > 0 ? Math.floor((completed / total) * 100) : 0;
  return (
    <ProgressLine
      text={t('home.progress', { completed, count: total, percent })}
      value={completed}
      max={total}
      label={t('home.progressLabel')}
    />
  );
}
