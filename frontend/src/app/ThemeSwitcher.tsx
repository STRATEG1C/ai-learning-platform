import { Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SegmentedControl, type SegmentedOption } from '@/components/SegmentedControl';
import { useSettingsStore, type ThemeSetting } from '@/features/settings/settingsStore';

export function ThemeSwitcher() {
  const { t } = useTranslation();
  const theme = useSettingsStore((state) => state.theme);
  const setTheme = useSettingsStore((state) => state.setTheme);

  const options: SegmentedOption<ThemeSetting>[] = [
    { value: 'system', label: t('theme.system'), icon: <Monitor size={16} aria-hidden="true" /> },
    { value: 'light', label: t('theme.light'), icon: <Sun size={16} aria-hidden="true" /> },
    { value: 'dark', label: t('theme.dark'), icon: <Moon size={16} aria-hidden="true" /> },
  ];

  return (
    <SegmentedControl
      label={t('theme.label')}
      value={theme}
      onChange={setTheme}
      options={options}
      iconOnly
    />
  );
}
