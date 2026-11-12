import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useRouteError } from 'react-router';
import { Button } from '@/components/Button';
import { Panel } from '@/components/Panel';
import { ContentNotFoundError } from '@/data/contentRepository';
import { useContentLocale } from '@/data/hooks';
import { isStaleChunkError, reloadOnce } from '@/lib/staleChunk';
import { NotFoundPage } from '@/pages/NotFoundPage';
import styles from './RouteError.module.css';

/** Error element shown inside the app shell. Unknown content is a 404; anything else is an error panel. */
export function RouteError() {
  const error = useRouteError();
  const { t } = useTranslation();
  const locale = useContentLocale();
  const location = useLocation();
  const navigate = useNavigate();

  if (error instanceof ContentNotFoundError) return <NotFoundPage />;

  function retry() {
    // A missing code chunk needs a full reload (once). Anything else just renders the route
    // again: a new location state resets the error boundary, and failed loads aren't cached.
    if (isStaleChunkError(error) && reloadOnce()) return;
    void navigate(location, { replace: true, state: { retry: Date.now() } });
  }

  return (
    <Panel aria-labelledby="error-title" role="alert">
      <h1 id="error-title">{t('error.title')}</h1>
      <p>{t('error.text')}</p>
      {import.meta.env.DEV && error instanceof Error && <pre>{error.message}</pre>}
      <div className={styles.actions}>
        <Button onClick={retry}>{t('error.retry')}</Button>
        <Link to={`/${locale}`}>{t('error.back')}</Link>
      </div>
    </Panel>
  );
}
