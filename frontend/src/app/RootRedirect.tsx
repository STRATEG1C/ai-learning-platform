import { Navigate } from 'react-router';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { resolveLocale } from '@/i18n/resolveLocale';

export function RootRedirect() {
  const saved = useSettingsStore((state) => state.locale);
  const locale = resolveLocale({ saved, browser: navigator.languages });
  return <Navigate to={`/${locale}`} replace />;
}
