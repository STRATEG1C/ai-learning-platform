import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Panel } from '@/components/Panel';
import { SegmentedControl, type SegmentedOption } from '@/components/SegmentedControl';
import { AVATAR_ITEMS, type AvatarBody } from '@/domain/avatar';
import { useAvatarLoadout } from '@/features/progress/hooks';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { PixelArt } from './PixelArt';
import { drawItemIcon } from './sprites';
import styles from './AvatarCard.module.css';

/** The hero's items, one for every finished course, and the guy / girl choice. The next item stays a secret. */
export function AvatarCard() {
  const { t } = useTranslation();
  const loadout = useAvatarLoadout();
  const body = useSettingsStore((state) => state.avatarBody);
  const setBody = useSettingsStore((state) => state.setAvatarBody);
  const icons = useMemo(
    () => loadout.earned.map((item) => ({ item, icon: drawItemIcon(item.id, body) })),
    [body, loadout],
  );

  const bodyOptions: SegmentedOption<AvatarBody>[] = [
    { value: 'guy', label: t('profile.avatar.body.guy') },
    { value: 'girl', label: t('profile.avatar.body.girl') },
  ];
  const count = loadout.earned.length;
  const hint = !loadout.next
    ? t('profile.avatar.allDone')
    : count === 0
      ? t('profile.avatar.nextFirst')
      : t('profile.avatar.next');

  return (
    <Panel className={styles.card} aria-labelledby="profile-hero">
      <div className={styles.info}>
        <div className={styles.head}>
          <h2 id="profile-hero" className={styles.title}>
            {t('profile.avatar.title')}
          </h2>
          <SegmentedControl
            label={t('profile.avatar.body.label')}
            value={body}
            onChange={setBody}
            options={bodyOptions}
          />
        </div>
        <p className={styles.count}>
          {t('profile.avatar.count', { earned: count, count: AVATAR_ITEMS.length })}
        </p>
        <ul className={styles.items} aria-label={t('profile.avatar.itemsLabel')}>
          {icons.map(({ item, icon }) => (
            <li key={item.id} className={styles.item}>
              <span className={styles.icon}>
                <PixelArt
                  canvas={icon}
                  className={styles.iconArt}
                  style={{ inlineSize: `calc(${icon.width} * var(--icon-pixel))` }}
                />
              </span>
              <span className={styles.name}>{t(`profile.avatar.items.${item.id}`)}</span>
            </li>
          ))}
          {loadout.next && (
            <li className={styles.item} data-secret="true">
              <span className={styles.icon} aria-hidden="true">
                ?
              </span>
              <span className={styles.name}>{t('profile.avatar.secret')}</span>
            </li>
          )}
        </ul>
        <p className={styles.hint}>{hint}</p>
      </div>
    </Panel>
  );
}
