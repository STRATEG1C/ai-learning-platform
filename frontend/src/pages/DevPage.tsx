import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader } from '@/app/Loader';
import { useDocumentTitle } from '@/i18n/useDocumentTitle';
import { ContentInspector } from '@/pages/ContentInspector';
import { TokenPreview } from '@/pages/TokenPreview';

/** Developer panels. Only registered in development builds (see the router). */
export function DevPage() {
  const { t } = useTranslation();
  useDocumentTitle('dev.title');
  return (
    <div>
      <h1>{t('dev.title')}</h1>
      <TokenPreview />
      <Suspense fallback={<Loader />}>
        <ContentInspector />
      </Suspense>
    </div>
  );
}
