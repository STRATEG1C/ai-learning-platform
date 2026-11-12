import type { ReactNode } from 'react';
import '@/i18n';
import { useApplyTheme } from '@/features/settings/useApplyTheme';

export function AppProviders({ children }: { children: ReactNode }) {
  useApplyTheme();
  return <>{children}</>;
}
