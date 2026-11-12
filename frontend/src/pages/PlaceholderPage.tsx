import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Panel } from '@/components/Panel';
import { useDocumentTitle } from '@/i18n/useDocumentTitle';

interface PlaceholderPageProps {
  titleKey: string;
  placeholderKey: string;
  values?: Record<string, string | undefined>;
  children?: ReactNode;
}

/** Shared markup for the M1 placeholder pages. */
export function PlaceholderPage({
  titleKey,
  placeholderKey,
  values,
  children,
}: PlaceholderPageProps) {
  const { t } = useTranslation();
  useDocumentTitle(titleKey);
  return (
    <Panel aria-labelledby="page-title">
      <h1 id="page-title">{t(titleKey)}</h1>
      <p>{t(placeholderKey, { ...values })}</p>
      {children}
    </Panel>
  );
}
