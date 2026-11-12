import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { Panel } from '@/components/Panel';
import { ContentNotFoundError } from '@/data/contentRepository';
import { useContentLocale, useCourse, useSectionIntro } from '@/data/hooks';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { IdBadge } from '@/features/lesson/IdBadge';
import { LessonFacts } from '@/features/lesson/LessonFacts';
import { MarkdownContent } from '@/features/lesson/markdown/MarkdownContent';
import { useDocumentTitleText } from '@/i18n/useDocumentTitle';
import { FallbackNotice } from '@/pages/FallbackNotice';
import styles from './SectionPage.module.css';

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
    <Panel aria-labelledby="page-title" className={styles.page}>
      <h1 id="page-title" className={styles.title}>
        {section.title}
      </h1>
      <p className={styles.summary}>{section.summary}</p>
      {(section.isFallback || intro.isFallback) && <FallbackNotice />}
      <MarkdownContent body={intro.body} lang={intro.isFallback ? 'en' : undefined} />
      <h2>{t('content.lessons')}</h2>
      <ol className={styles.list}>
        {lessons.map((lesson) => (
          <li key={lesson.id}>
            <Link
              className={styles.card}
              data-boss={lesson.type === 'boss'}
              style={biomeStyle(section.biome)}
              to={`/${locale}/${section.id}/${lesson.slug}`}
            >
              <span className={styles.cardHead}>
                <IdBadge id={lesson.id} boss={lesson.type === 'boss'} biome={section.biome} />
                <span className={styles.cardTitle}>{lesson.title}</span>
              </span>
              <span className={styles.cardSummary}>{lesson.summary}</span>
              <LessonFacts lesson={lesson} />
            </Link>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
