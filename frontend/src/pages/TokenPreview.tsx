import { Button } from '@/components/Button';
import { useDevTranslation } from '@/i18n/devStrings';
import styles from './TokenPreview.module.css';

const BIOMES = [
  'meadow',
  'forest',
  'mines',
  'forge',
  'village',
  'sky',
  'castle',
  'prairie',
] as const;

/** Development-only helper for checking the themes by eye. */
export function TokenPreview() {
  const { t, ready } = useDevTranslation();
  if (!ready) return null;
  return (
    <section className={styles.preview} aria-labelledby="token-preview-title">
      <h2 id="token-preview-title">{t('tokenPreview.title')}</h2>
      <h3>{t('tokenPreview.buttons')}</h3>
      <div className={styles.row}>
        <Button variant="primary">{t('tokenPreview.primary')}</Button>
        <Button variant="secondary">{t('tokenPreview.secondary')}</Button>
        <Button variant="ghost">{t('tokenPreview.ghost')}</Button>
        <Button variant="primary" disabled>
          {t('tokenPreview.disabled')}
        </Button>
      </div>
      <h3>{t('tokenPreview.biomes')}</h3>
      <ul className={styles.swatches}>
        {BIOMES.map((biome) => (
          <li key={biome} className={styles.swatch} data-biome={biome}>
            {t(`tokenPreview.biome.${biome}`)}
          </li>
        ))}
      </ul>
    </section>
  );
}
