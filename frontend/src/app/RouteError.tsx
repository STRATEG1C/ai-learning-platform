import { useTranslation } from 'react-i18next';
import { Link, useRouteError } from 'react-router';
import { Panel } from '@/components/Panel';
import { ContentNotFoundError } from '@/data/contentRepository';
import { useContentLocale } from '@/data/hooks';
import { NotFoundPage } from '@/pages/NotFoundPage';

/** Error element shown inside the app shell. Unknown content is a 404; anything else is an error panel. */
export function RouteError() {
  const error = useRouteError();
  const { t } = useTranslation();
  const locale = useContentLocale();

  if (error instanceof ContentNotFoundError) return <NotFoundPage />;

  return (
    <Panel aria-labelledby="error-title" role="alert">
      <h1 id="error-title">{t('error.title')}</h1>
      <p>{t('error.text')}</p>
      {import.meta.env.DEV && error instanceof Error && <pre>{error.message}</pre>}
      <Link to={`/${locale}`}>{t('error.back')}</Link>
    </Panel>
  );
}
