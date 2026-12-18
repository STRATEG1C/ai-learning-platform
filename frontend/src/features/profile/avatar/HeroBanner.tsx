import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useAvatarLoadout } from '@/features/progress/hooks';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { PixelArt } from './PixelArt';
import { drawAvatar } from './sprites';
import styles from './HeroBanner.module.css';

/** The hero in their room, as a cover across the top of the profile page, with the page title on it. */
export function HeroBanner({ title }: { title: string }) {
  const { t } = useTranslation();
  const loadout = useAvatarLoadout();
  const body = useSettingsStore((state) => state.avatarBody);
  const scene = useMemo(() => drawAvatar(body, loadout), [body, loadout]);
  return (
    <div className={styles.banner} data-stage={loadout.stage}>
      <PixelArt
        canvas={scene}
        className={styles.scene}
        slice
        label={t('profile.avatar.label', { stage: t(`profile.avatar.stage.${loadout.stage}`) })}
      />
      <h1 className={styles.title}>{title}</h1>
    </div>
  );
}
