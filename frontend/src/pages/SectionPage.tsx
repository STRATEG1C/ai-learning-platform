import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { Panel } from '@/components/Panel';
import { ProgressBar } from '@/components/ProgressBar';
import { ContentNotFoundError } from '@/data/contentRepository';
import { useCourse, useSectionIntro } from '@/data/hooks';
import { LessonRow } from '@/features/list/LessonRow';
import { useCurrentLesson, useSectionProgress } from '@/features/progress/hooks';
import { MarkdownContent } from '@/features/lesson/markdown/MarkdownContent';
import { useDocumentTitleText } from '@/i18n/useDocumentTitle';
import { FallbackNotice } from '@/pages/FallbackNotice';
import styles from './SectionPage.module.css';

export function SectionPage() {
  const { t } = useTranslation();
  const { sectionId = '' } = useParams();
  const current = useCurrentLesson();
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
            <LessonRow
              lesson={lesson}
              biome={section.biome}
              isCurrent={lesson.id === current?.id}
            />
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
