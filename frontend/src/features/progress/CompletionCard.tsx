import { Check } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import type { LessonMeta } from '@/domain/types';
import { QUIZ_ELEMENT_ID } from '@/features/lesson/quiz/quizElementId';
import { prefersReducedMotion } from '@/features/lesson/motion';
import { celebrate, originOf } from '@/lib/confetti';
import { formatDate } from '@/lib/formatDate';
import { useContentLocale } from '@/data/hooks';
import { useLessonProgress, useProgressActions } from './hooks';
import styles from './CompletionCard.module.css';

/** The card above Previous / Next: how the lesson stands, and the boss "Complete" button. */
export function CompletionCard({ lesson }: { lesson: LessonMeta }) {
  const { t } = useTranslation();
  const locale = useContentLocale();
  const progress = useLessonProgress(lesson.id);
  const { completeBoss } = useProgressActions();
  const [announcement, setAnnouncement] = useState('');
  const cardRef = useRef<HTMLDivElement>(null);
  const focusAfterComplete = useRef(false);
  const isBoss = lesson.type === 'boss';
  const completed = progress.status === 'completed';

  // After pressing "Complete", the button is gone: move focus to the completed card.
  useEffect(() => {
    if (completed && focusAfterComplete.current) {
      focusAfterComplete.current = false;
      cardRef.current?.focus();
    }
  }, [completed]);

  function handleComplete() {
    focusAfterComplete.current = true;
    completeBoss(lesson.id);
    celebrate({ origin: originOf(cardRef.current), intensity: 'big' });
    setAnnouncement(t('completion.bossAnnouncement', { xp: lesson.xp }));
  }

  function goToQuiz(event: MouseEvent<HTMLAnchorElement>) {
    const quiz = document.getElementById(QUIZ_ELEMENT_ID);
    if (!quiz) return;
    event.preventDefault();
    quiz.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    quiz.focus({ preventScroll: true });
  }

  const quizLink = (
    <a className={styles.link} href={`#${QUIZ_ELEMENT_ID}`} onClick={goToQuiz}>
      {t('completion.goToQuiz')}
    </a>
  );

  let body;
  if (completed) {
    const at = isBoss ? progress.bossCompletedAt : progress.quiz?.at;
    body = (
      <p className={styles.done}>
        <Check size={20} aria-hidden="true" />
        <span>
          {t('completion.completedOn', {
            date: at ? formatDate(at, locale) : '',
            xp: progress.xp,
          })}
        </span>
      </p>
    );
  } else if (isBoss) {
    body = (
      <Button size="lg" onClick={handleComplete}>
        {t('completion.completeBoss', { xp: lesson.xp })}
      </Button>
    );
  } else if (progress.status === 'in-progress' && progress.quiz) {
    body = (
      <>
        <p>
          {progress.quizChanged
            ? t('completion.quizChanged')
            : t('completion.inProgress', {
                correct: progress.quiz.correct,
                total: progress.quiz.total,
                xp: progress.xp,
                max: progress.maxXp,
              })}
        </p>
        {quizLink}
      </>
    );
  } else {
    body = (
      <>
        <p>{t('completion.new', { xp: progress.maxXp })}</p>
        {quizLink}
      </>
    );
  }

  return (
    <section aria-label={t('completion.label')} className={styles.wrapper}>
      <div
        ref={cardRef}
        tabIndex={-1}
        className={styles.card}
        data-status={completed ? 'completed' : 'open'}
      >
        {body}
      </div>
      <VisuallyHidden role="status">{announcement}</VisuallyHidden>
    </section>
  );
}
