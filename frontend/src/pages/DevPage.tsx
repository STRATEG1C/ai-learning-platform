import { Suspense } from 'react';
import { Loader } from '@/app/Loader';
import { useDevTranslation } from '@/i18n/devStrings';
import { useDocumentTitleText } from '@/i18n/useDocumentTitle';
import { ContentInspector } from '@/pages/ContentInspector';
import { TokenPreview } from '@/pages/TokenPreview';

/** Developer panels. Only registered in development builds (see the router). */
export function DevPage() {
  const { t, ready } = useDevTranslation();
  useDocumentTitleText(ready ? t('title') : '');
  if (!ready) return <Loader />;
  return (
    <div>
      <h1>{t('title')}</h1>
      <TokenPreview />
      <Suspense fallback={<Loader />}>
        <ContentInspector />
      </Suspense>
    </div>
  );
}
