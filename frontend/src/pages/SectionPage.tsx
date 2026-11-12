import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { Panel } from '@/components/Panel';
import { ContentNotFoundError } from '@/data/contentRepository';
import { useContentLocale, useCourse, useSectionIntro } from '@/data/hooks';
import { useDocumentTitleText } from '@/i18n/useDocumentTitle';
import { FallbackNotice } from '@/pages/FallbackNotice';
import styles from './ContentPages.module.css';

export function SectionPage() {
  const { t } = useTranslation();
  const { sectionId = '' } = useParams();
  const locale = useContentLocale();
  const course = useCourse();
  const intro = useSectionIntro(sectionId);
  const section = course.sections.find((s) => s.id === sectionId);
  useDocumentTitleText(section?.title ?? '');
  if (!section) throw new ContentNotFoundError(`Unknown section "${sectionId}"`);
  const lessons = course.lessons.filter((lesson) => lesson.sectionId === section.id);

  return (
    <Panel aria-labelledby="page-title">
      <h1 id="page-title">{section.title}</h1>
      <p className={styles.summary}>{section.summary}</p>
      {(section.isFallback || intro.isFallback) && <FallbackNotice />}
      <pre className={styles.body} lang={intro.isFallback ? 'en' : undefined}>
        {intro.body}
      </pre>
      <h2>{t('content.lessons')}</h2>
      <ol className={styles.lessonList}>
        {lessons.map((lesson) => (
          <li key={lesson.id}>
            <Link className={styles.link} to={`/${locale}/${section.id}/${lesson.slug}`}>
              {lesson.id} · {lesson.title}
            </Link>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
