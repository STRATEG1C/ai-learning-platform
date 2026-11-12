import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

/** Sets document.title to "<Page> · Python Journey", translated. */
export function useDocumentTitle(pageTitleKey: string): void {
  const { t, i18n } = useTranslation();
  const page = t(pageTitleKey);
  const title = t('app.titleTemplate', { page, app: t('app.name') });

  useEffect(() => {
    document.title = title;
  }, [title, i18n.language]);
}
