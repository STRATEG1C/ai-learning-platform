import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { Panel } from '@/components/Panel';
import { ProgressBar } from '@/components/ProgressBar';
import { ContentNotFoundError } from '@/data/contentRepository';
import { useContentLocale, useCourse, useSectionIntro } from '@/data/hooks';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import type { LessonMeta, Section } from '@/domain/types';
import { useCurrentLesson, useLessonProgress, useSectionProgress } from '@/features/progress/hooks';
import { StatusIcon } from '@/features/progress/StatusIcon';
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
      <SectionProgress sectionId={section.id} />
      <h2>{t('content.lessons')}</h2>
      <ol className={styles.list}>
        {lessons.map((lesson) => (
          <li key={lesson.id}>
            <LessonCard lesson={lesson} section={section} locale={locale} />
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function SectionProgress({ sectionId }: { sectionId: string }) {
  const { t } = useTranslation();
  const { completed, total } = useSectionProgress(sectionId);
  const text = t('progress.sectionCompleted', { completed, total });
  return (
    <div className={styles.progress}>
      <p className={styles.progressText}>{text}</p>
      <ProgressBar
        value={completed}
        max={total}
        label={t('progress.sectionLabel')}
        valueText={text}
      />
    </div>
  );
}

function LessonCard({
  lesson,
  section,
  locale,
}: {
  lesson: LessonMeta;
  section: Section;
  locale: string;
}) {
  const { t } = useTranslation();
  const progress = useLessonProgress(lesson.id);
  const current = useCurrentLesson();
  const isCurrent = current?.id === lesson.id;
  return (
    <Link
      className={styles.card}
      data-boss={lesson.type === 'boss'}
      data-current={isCurrent}
      style={biomeStyle(section.biome)}
      to={`/${locale}/${section.id}/${lesson.slug}`}
    >
      <span className={styles.cardHead}>
        <StatusIcon status={progress.status} />
        <IdBadge id={lesson.id} boss={lesson.type === 'boss'} biome={section.biome} />
        <span className={styles.cardTitle}>{lesson.title}</span>
        {progress.status === 'in-progress' && progress.quiz && (
          <span className={styles.score}>
            {t('progress.score', { correct: progress.quiz.correct, total: progress.quiz.total })}
          </span>
        )}
        {isCurrent && <span className={styles.here}>{t('progress.youAreHere')}</span>}
      </span>
      <span className={styles.cardSummary}>{lesson.summary}</span>
      <LessonFacts lesson={lesson} />
    </Link>
  );
}
