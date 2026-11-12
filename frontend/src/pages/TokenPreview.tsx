import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import styles from './TokenPreview.module.css';

const BIOMES = ['meadow', 'mines', 'forge', 'village', 'sky', 'castle'] as const;

/** Development-only helper for checking the themes by eye. */
export function TokenPreview() {
  const { t } = useTranslation();
  return (
    <section className={styles.preview} aria-labelledby="token-preview-title">
      <h2 id="token-preview-title">{t('devPreview.title')}</h2>
      <h3>{t('devPreview.buttons')}</h3>
      <div className={styles.row}>
        <Button variant="primary">{t('devPreview.primary')}</Button>
        <Button variant="secondary">{t('devPreview.secondary')}</Button>
        <Button variant="ghost">{t('devPreview.ghost')}</Button>
        <Button variant="primary" disabled>
          {t('devPreview.disabled')}
        </Button>
      </div>
      <h3>{t('devPreview.biomes')}</h3>
      <ul className={styles.swatches}>
        {BIOMES.map((biome) => (
          <li key={biome} className={styles.swatch} data-biome={biome}>
            {t(`devPreview.biome.${biome}`)}
          </li>
        ))}
      </ul>
    </section>
  );
}
