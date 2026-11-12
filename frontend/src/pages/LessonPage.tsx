import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { Panel } from '@/components/Panel';
import { useLesson } from '@/data/hooks';
import { useDocumentTitleText } from '@/i18n/useDocumentTitle';
import { FallbackNotice } from '@/pages/FallbackNotice';
import styles from './ContentPages.module.css';

export function LessonPage() {
  const { t } = useTranslation();
  const { sectionId = '', lessonSlug = '' } = useParams();
  const lesson = useLesson(sectionId, lessonSlug);
  useDocumentTitleText(lesson.title);

  return (
    <Panel aria-labelledby="page-title">
      <p>{t('content.lessonId', { id: lesson.id })}</p>
      <h1 id="page-title">{lesson.title}</h1>
      <p className={styles.summary}>{lesson.summary}</p>
      <ul className={styles.meta}>
        <li>{t('content.duration', { count: lesson.durationMin })}</li>
        <li>{t('content.xp', { count: lesson.xp })}</li>
      </ul>
      {lesson.isFallback && <FallbackNotice />}
      {/* TODO(M6): render Markdown instead of plain text. */}
      <pre className={styles.body} lang={lesson.isFallback ? 'en' : undefined}>
        {lesson.body}
      </pre>
    </Panel>
  );
}
