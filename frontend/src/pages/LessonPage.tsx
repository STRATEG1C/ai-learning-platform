import { useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { Panel } from '@/components/Panel';
import { useContentLocale, useCourse, useLesson } from '@/data/hooks';
import { Breadcrumbs } from '@/features/lesson/Breadcrumbs';
import { IdBadge } from '@/features/lesson/IdBadge';
import { LessonFacts } from '@/features/lesson/LessonFacts';
import { LessonNav } from '@/features/lesson/LessonNav';
import { MarkdownContent } from '@/features/lesson/markdown/MarkdownContent';
import { Toc } from '@/features/lesson/Toc';
import { useLessonScroll } from '@/features/lesson/useLessonScroll';
import type { QuizResult } from '@/features/lesson/quiz/quizMachine';
import { quizOutcome, type QuizOutcome } from '@/domain/progress';
import { CompletionCard } from '@/features/progress/CompletionCard';
import { useLessonProgress, useProgressActions } from '@/features/progress/hooks';
import { StatusBadge } from '@/features/progress/StatusBadge';
import { useDocumentTitleText } from '@/i18n/useDocumentTitle';
import { FallbackNotice } from '@/pages/FallbackNotice';
import styles from './LessonPage.module.css';

export function LessonPage() {
  const { t } = useTranslation();
  const { sectionId = '', lessonSlug = '' } = useParams();
  const locale = useContentLocale();
  const course = useCourse();
  const lesson = useLesson(sectionId, lessonSlug);
  const contentRef = useRef<HTMLDivElement>(null);
  const progress = useLessonProgress(lesson.id);
  const { recordQuiz } = useProgressActions();
  useDocumentTitleText(lesson.title);
  useLessonScroll(`${locale}/${sectionId}/${lessonSlug}`);

  // Every finished attempt replaces the saved result (spec §4.6).
  const handleQuizFinish = useCallback(
    (result: QuizResult): QuizOutcome => {
      const { before, after } = recordQuiz(lesson.id, result);
      return quizOutcome(lesson, before, after);
    },
    [lesson, recordQuiz],
  );

  const section = course.sections.find((s) => s.id === lesson.sectionId);
  const position = course.lessons.findIndex((l) => l.id === lesson.id);
  const previous = position > 0 ? course.lessons[position - 1] : undefined;
  const next = position >= 0 ? course.lessons[position + 1] : undefined;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Breadcrumbs
          items={[
            { label: t('lesson.breadcrumbs.course'), to: `/${locale}` },
            { label: section?.title ?? sectionId, to: `/${locale}/${sectionId}` },
            { label: lesson.title },
          ]}
        />
        <div className={styles.titleRow}>
          <IdBadge id={lesson.id} boss={lesson.type === 'boss'} biome={section?.biome} />
          <StatusBadge progress={progress} />
          {import.meta.env.DEV && lesson.status === 'draft' && (
            <span className={styles.draft}>{t('content.draftBadge')}</span>
          )}
          <h1 className={styles.title}>{lesson.title}</h1>
        </div>
        <p className={styles.summary}>{lesson.summary}</p>
        <div className={styles.facts}>
          <LessonFacts lesson={lesson} />
          {lesson.isFallback && <FallbackNotice />}
        </div>
      </header>
      <div className={styles.layout}>
        <div className={styles.toc}>
          <Toc contentRef={contentRef} contentKey={`${locale}/${lesson.id}`} />
        </div>
        <Panel className={styles.content}>
          <div ref={contentRef}>
            <MarkdownContent
              body={lesson.body}
              lang={lesson.isFallback ? 'en' : undefined}
              onQuizFinish={handleQuizFinish}
            />
          </div>
        </Panel>
      </div>
      <CompletionCard lesson={lesson} />
      <LessonNav locale={locale} previous={previous} next={next} />
    </div>
  );
}
