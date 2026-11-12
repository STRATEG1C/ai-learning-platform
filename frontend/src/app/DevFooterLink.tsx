import { Link } from 'react-router';
import { useDevTranslation } from '@/i18n/devStrings';

/** The footer link to the developer page. Only rendered in development builds. */
export function DevFooterLink({ lang }: { lang: string }) {
  const { t, ready } = useDevTranslation();
  if (!ready) return null;
  return (
    <>
      {' · '}
      <Link to={`/${lang}/dev`}>{t('footerLink')}</Link>
    </>
  );
}
