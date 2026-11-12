import { Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { ButtonLink } from '@/components/ButtonLink';
import { Panel } from '@/components/Panel';
import { SilentErrorBoundary } from '@/components/SilentErrorBoundary';
import { useCourse } from '@/data/hooks';
import { currentLessonId } from '@/domain/progress';
import { useProgressStore } from '@/features/progress/progressStore';
import { resolveLocale } from '@/i18n/resolveLocale';
import type { Locale } from '@/i18n/locales';
import { useSettingsStore } from '@/features/settings/settingsStore';
import { useDocumentTitle } from '@/i18n/useDocumentTitle';
import { NotFoundScene } from './NotFoundScene';
import styles from './NotFoundPage.module.css';

/** Works inside the app shell (unknown content) and outside it (unknown top-level paths). */
export function NotFoundPage() {
  const { t } = useTranslation();
  const { lang } = useParams();
  const saved = useSettingsStore((state) => state.locale);
  const locale = resolveLocale({ urlLang: lang, saved, browser: navigator.languages });
  useDocumentTitle('notFound.title');

  return (
    <Panel aria-labelledby="page-title" className={styles.panel}>
      <NotFoundScene className={styles.scene} />
      <h1 id="page-title" className={styles.title}>
        {t('notFound.title')}
      </h1>
      <p className={styles.text}>{t('notFound.text')}</p>
      <div className={styles.actions}>
        <ButtonLink to={`/${locale}?view=map`} size="lg">
          {t('notFound.home')}
        </ButtonLink>
        {/* The scene and the main action show at once; this one waits for the course. */}
        <SilentErrorBoundary>
          <Suspense fallback={null}>
            <ContinueLink locale={locale} />
          </Suspense>
        </SilentErrorBoundary>
      </div>
    </Panel>
  );
}

function ContinueLink({ locale }: { locale: Locale }) {
  const { t } = useTranslation();
  const { lessons } = useCourse(locale);
  const progress = useProgressStore((state) => state.progress);
  const current = lessons.find((lesson) => lesson.id === currentLessonId(lessons, progress));
  if (!current) return null;
  return (
    <ButtonLink
      to={`/${locale}/${current.sectionId}/${current.slug}`}
      variant="secondary"
      size="lg"
    >
      {t('notFound.continue')}
    </ButtonLink>
  );
}
