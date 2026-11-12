import { Clock, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { LessonMeta } from '@/domain/types';
import styles from './LessonFacts.module.css';

/** Duration and XP chips. */
export function LessonFacts({ lesson }: { lesson: Pick<LessonMeta, 'durationMin' | 'xp'> }) {
  const { t } = useTranslation();
  return (
    <ul className={styles.facts}>
      <li className={styles.chip}>
        <Clock size={16} aria-hidden="true" />
        <span>{t('content.duration', { count: lesson.durationMin })}</span>
      </li>
      <li className={styles.chip}>
        <Star size={16} aria-hidden="true" />
        <span>{t('content.xp', { count: lesson.xp })}</span>
      </li>
    </ul>
  );
}
