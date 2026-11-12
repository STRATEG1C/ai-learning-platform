import { Castle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Biome } from '@/domain/types';
import { biomeStyle } from './biomeStyle';
import styles from './IdBadge.module.css';

interface IdBadgeProps {
  id: string;
  boss?: boolean;
  biome?: Biome;
}

/** The lesson id in its section's biome colors. Boss levels get a castle and a "Boss" label. */
export function IdBadge({ id, boss = false, biome }: IdBadgeProps) {
  const { t } = useTranslation();
  return (
    <span className={styles.badge} data-boss={boss} style={biomeStyle(biome)}>
      {boss && <Castle size={16} aria-hidden="true" />}
      <span>{id}</span>
      {boss && <span className={styles.label}>{t('lesson.boss')}</span>}
    </span>
  );
}
