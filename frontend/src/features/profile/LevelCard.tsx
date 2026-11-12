import { useTranslation } from 'react-i18next';
import { Panel } from '@/components/Panel';
import { ProgressBar } from '@/components/ProgressBar';
import { useXp } from '@/features/progress/hooks';
import { LevelBadge } from './LevelBadge';
import styles from './LevelCard.module.css';

export function LevelCard() {
  const { t } = useTranslation();
  const { xp, level, levelStartXp, nextLevelXp } = useXp();
  const toNext = t('xp.toNextLevel', { xp: nextLevelXp - xp, level: level + 1 });
  return (
    <Panel className={styles.card} aria-label={t('profile.level.label')}>
      <LevelBadge level={level} />
      <div className={styles.info}>
        <p className={styles.xp}>{t('xp.amount', { xp })}</p>
        <ProgressBar
          value={xp}
          min={levelStartXp}
          max={nextLevelXp}
          label={t('xp.barLabel')}
          valueText={toNext}
        />
        <p className={styles.next}>{toNext}</p>
      </div>
    </Panel>
  );
}
