import { lazy, Suspense, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { Panel } from '@/components/Panel';
import { useContentLocale, useCatalog, useLesson } from '@/data/hooks';
import { Breadcrumbs } from '@/features/lesson/Breadcrumbs';
import { biomeStyle } from '@/features/lesson/biomeStyle';
import { IdBadge } from '@/features/lesson/IdBadge';
import { LessonFacts } from '@/features/lesson/LessonFacts';
import { LessonNav } from '@/features/lesson/LessonNav';
import { MarkdownSkeleton } from '@/features/lesson/markdown/MarkdownSkeleton';
import { Toc } from '@/features/lesson/Toc';
import { useLessonScroll } from '@/features/lesson/useLessonScroll';
import type { QuizResult } from '@/features/lesson/quiz/quizMachine';
import { quizOutcome, type QuizOutcome } from '@/domain/progress';
import { CompletionCard } from '@/features/progress/CompletionCard';
import { CourseLockNotice, LessonLockNotice } from '@/features/progress/CourseLockNotice';
import {
  useCourseLock,
  useLessonLocks,
  useLessonProgress,
  useProgressActions,
} from '@/features/progress/hooks';
import { StatusBadge } from '@/features/progress/StatusBadge';
import { useDocumentTitleText } from '@/i18n/useDocumentTitle';
import { FallbackNotice } from '@/pages/FallbackNotice';
import styles from './LessonPage.module.css';

// The Markdown renderer and the syntax highlighter are the biggest part of this page. They load
// on their own, so the header can show as soon as the lesson data is there.
const MarkdownContent = lazy(async () => ({
  default: (await import('@/features/lesson/markdown/MarkdownContent')).MarkdownContent,
}));

export function LessonPage() {
  const { t } = useTranslation();
  const { courseId = '', lessonSlug = '' } = useParams();
  const locale = useContentLocale();
  const catalog = useCatalog();
  const lesson = useLesson(courseId, lessonSlug);
  const contentRef = useRef<HTMLDivElement>(null);
  const progress = useLessonProgress(lesson.id);
  const { recordQuiz } = useProgressActions();
  const missing = useCourseLock(lesson.courseId);
  const lessonLocks = useLessonLocks();
  const before = lessonLocks.get(lesson.id);
  useDocumentTitleText(lesson.title);
  useLessonScroll(`${locale}/${courseId}/${lessonSlug}`);

  // Every finished attempt replaces the saved result (spec §4.6).
  const handleQuizFinish = useCallback(
    (result: QuizResult): QuizOutcome => {
      const { before, after } = recordQuiz(lesson.id, result);
      return quizOutcome(lesson, before, after);
    },
    [lesson, recordQuiz],
  );

  const course = catalog.courses.find((s) => s.id === lesson.courseId);
  const siblings = catalog.lessons.filter((l) => l.courseId === lesson.courseId);
  const position = siblings.findIndex((l) => l.id === lesson.id);
  const previous = position > 0 ? siblings[position - 1] : undefined;
  const next = position >= 0 ? siblings[position + 1] : undefined;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Breadcrumbs
          items={[
            { label: t('lesson.breadcrumbs.course'), to: `/${locale}` },
            { label: course?.title ?? courseId, to: `/${locale}/${courseId}` },
            { label: lesson.title },
          ]}
        />
        <div className={styles.titleRow}>
          <IdBadge id={lesson.id} boss={lesson.type === 'boss'} biome={course?.biome} />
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
      {missing.length > 0 || before ? (
        <div className={styles.content}>
          {before && missing.length === 0 ? (
            <LessonLockNotice before={before} />
          ) : (
            course && <CourseLockNotice course={course} />
          )}
        </div>
      ) : (
        <>
          <div className={styles.toc}>
            <Toc contentRef={contentRef} contentKey={`${locale}/${lesson.id}`} />
          </div>
          <Panel className={styles.content} style={biomeStyle(course?.biome)}>
            <div ref={contentRef}>
              <Suspense fallback={<MarkdownSkeleton />}>
                <MarkdownContent
                  body={lesson.body}
                  lang={lesson.isFallback ? 'en' : undefined}
                  onQuizFinish={handleQuizFinish}
                />
              </Suspense>
            </div>
          </Panel>
          <CompletionCard lesson={lesson} />
          <LessonNav
            locale={locale}
            previous={previous}
            next={next}
            nextLocked={next !== undefined && lessonLocks.has(next.id)}
          />
        </>
      )}
    </div>
  );
}
