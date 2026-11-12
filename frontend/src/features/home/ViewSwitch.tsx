import { List, Map as MapIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SegmentedControl, type SegmentedOption } from '@/components/SegmentedControl';
import type { ViewSetting } from '@/features/settings/settingsStore';

/** The Map / List switch of the course home. */
export function ViewSwitch({
  value,
  onChange,
}: {
  value: ViewSetting;
  onChange: (view: ViewSetting) => void;
}) {
  const { t } = useTranslation();
  const options: SegmentedOption<ViewSetting>[] = [
    { value: 'map', label: t('home.view.map'), icon: <MapIcon size={16} aria-hidden="true" /> },
    { value: 'list', label: t('home.view.list'), icon: <List size={16} aria-hidden="true" /> },
  ];
  return (
    <SegmentedControl
      label={t('home.viewLabel')}
      value={value}
      onChange={onChange}
      options={options}
    />
  );
}
