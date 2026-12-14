import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

/** Sets document.title to "<page> · Engineer Journey" from an already-translated page name. */
export function useDocumentTitleText(page: string): void {
  const { t, i18n } = useTranslation();
  const title = t('app.titleTemplate', { page, app: t('app.name') });

  useEffect(() => {
    document.title = title;
  }, [title, i18n.language]);
}

/** Sets document.title from a translation key. */
export function useDocumentTitle(pageTitleKey: string): void {
  const { t } = useTranslation();
  useDocumentTitleText(t(pageTitleKey));
}
