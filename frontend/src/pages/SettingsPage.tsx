import { List, Map as MapIcon, Monitor, Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitcher } from '@/app/LanguageSwitcher';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Panel } from '@/components/Panel';
import { SegmentedControl, type SegmentedOption } from '@/components/SegmentedControl';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { useCourseProgress, useProgressActions, useXp } from '@/features/progress/hooks';
import { DevTools } from '@/features/settings/DevTools';
import {
  useSettingsStore,
  type ThemeSetting,
  type ViewSetting,
} from '@/features/settings/settingsStore';
import { useDocumentTitle } from '@/i18n/useDocumentTitle';
import styles from './SettingsPage.module.css';

export function SettingsPage() {
  const { t } = useTranslation();
  useDocumentTitle('pages.settings.title');
  const theme = useSettingsStore((state) => state.theme);
  const setTheme = useSettingsStore((state) => state.setTheme);
  const preferredView = useSettingsStore((state) => state.preferredView);
  const setPreferredView = useSettingsStore((state) => state.setPreferredView);

  const themeOptions: SegmentedOption<ThemeSetting>[] = [
    { value: 'system', label: t('theme.system'), icon: <Monitor size={16} aria-hidden="true" /> },
    { value: 'light', label: t('theme.light'), icon: <Sun size={16} aria-hidden="true" /> },
    { value: 'dark', label: t('theme.dark'), icon: <Moon size={16} aria-hidden="true" /> },
  ];
  const viewOptions: SegmentedOption<ViewSetting>[] = [
    { value: 'map', label: t('settings.view.map'), icon: <MapIcon size={16} aria-hidden="true" /> },
    { value: 'list', label: t('settings.view.list'), icon: <List size={16} aria-hidden="true" /> },
  ];

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('pages.settings.title')}</h1>

      <Panel aria-labelledby="settings-appearance" className={styles.group}>
        <h2 id="settings-appearance" className={styles.groupTitle}>
          {t('settings.appearance')}
        </h2>
        <div className={styles.row}>
          <span className={styles.rowLabel}>{t('theme.label')}</span>
          <SegmentedControl
            label={t('theme.label')}
            value={theme}
            onChange={setTheme}
            options={themeOptions}
          />
        </div>
        <div className={styles.row}>
          <span className={styles.rowLabel}>{t('language.label')}</span>
          <LanguageSwitcher />
        </div>
      </Panel>

      <Panel aria-labelledby="settings-course" className={styles.group}>
        <h2 id="settings-course" className={styles.groupTitle}>
          {t('settings.course')}
        </h2>
        <div className={styles.row}>
          <span className={styles.rowLabel}>{t('settings.view.label')}</span>
          <SegmentedControl
            label={t('settings.view.label')}
            value={preferredView}
            onChange={setPreferredView}
            options={viewOptions}
          />
        </div>
      </Panel>

      <ProgressGroup />
      {import.meta.env.DEV && <DevTools />}
    </div>
  );
}

function ProgressGroup() {
  const { t } = useTranslation();
  const { completed, total } = useCourseProgress();
  const { xp, level } = useXp();
  const { reset } = useProgressActions();
  const [confirming, setConfirming] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  function handleConfirm() {
    reset();
    setConfirming(false);
    setAnnouncement(t('settings.reset.done'));
  }

  return (
    <Panel aria-labelledby="settings-progress" className={styles.group}>
      <h2 id="settings-progress" className={styles.groupTitle}>
        {t('settings.progress')}
      </h2>
      <p className={styles.summary}>
        {t('settings.summary', { completed, count: total, xp, level })}
      </p>
      <div>
        <Button
          variant="danger"
          onClick={() => {
            setAnnouncement('');
            setConfirming(true);
          }}
        >
          {t('settings.reset.button')}
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        title={t('settings.reset.title')}
        description={t('settings.reset.description')}
        confirmLabel={t('settings.reset.confirm')}
        cancelLabel={t('settings.reset.cancel')}
        onConfirm={handleConfirm}
        onCancel={() => setConfirming(false)}
      />
      <VisuallyHidden role="status">{announcement}</VisuallyHidden>
    </Panel>
  );
}
