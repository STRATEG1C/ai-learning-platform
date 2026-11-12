import { Star } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import type { QuizOutcome } from '@/domain/progress';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { celebrate, originOf } from '@/lib/confetti';
import { stars } from './quizMachine';
import { resultMessage } from './resultMessage';
import styles from './Quiz.module.css';

interface QuizResultsProps {
  correct: number;
  total: number;
  /** What this attempt changed in the saved progress. */
  outcome?: QuizOutcome | undefined;
  onRetry: () => void;
}

export function QuizResults({ correct, total, outcome, onRetry }: QuizResultsProps) {
  const { t } = useTranslation();
  const heading = useRef<HTMLParagraphElement>(null);
  const earned = stars(correct, total);
  const message = earned === 3 ? 'perfect' : earned === 2 ? 'good' : 'retry';

  useEffect(() => {
    heading.current?.focus();
  }, []);

  // A small burst when this attempt made the lesson completed. The card only exists after the
  // learner finished an attempt, so this never fires on page load. The ref stops a second burst
  // when React runs the effect twice in development.
  const card = useRef<HTMLDivElement>(null);
  const celebrated = useRef(false);
  const becameCompleted = outcome?.becameCompleted ?? false;
  useEffect(() => {
    if (!becameCompleted || celebrated.current) return;
    celebrated.current = true;
    celebrate({ origin: originOf(card.current), intensity: 'small' });
  }, [becameCompleted]);

  // The live region is on the page first and filled afterwards, so it is announced.
  const outcomeMessage = outcome ? resultMessage({ correct, total }, outcome) : null;
  const outcomeText = outcomeMessage
    ? [
        t(`lesson.quiz.outcome.${outcomeMessage.key}`, outcomeMessage.values),
        outcomeMessage.noteKey ? t(`lesson.quiz.outcome.${outcomeMessage.noteKey}`) : '',
      ]
        .filter(Boolean)
        .join(' ')
    : '';
  const status = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (status.current) status.current.textContent = outcomeText;
  }, [outcomeText]);

  return (
    <div ref={card} className={styles.card}>
      <p ref={heading} className={styles.resultTitle} tabIndex={-1}>
        {t('lesson.quiz.results', { correct, total })}
      </p>
      <p className={styles.stars}>
        {[1, 2, 3].map((n) => (
          <Star
            key={n}
            className={styles.star}
            data-earned={n <= earned}
            size={44}
            aria-hidden="true"
          />
        ))}
        <VisuallyHidden>{t('lesson.quiz.stars', { count: earned })}</VisuallyHidden>
      </p>
      <p>{t(`lesson.quiz.message.${message}`)}</p>
      <p ref={status} className={styles.outcome} role="status" />
      <div className={styles.actions}>
        <Button size="lg" variant="secondary" onClick={onRetry}>
          {t('lesson.quiz.tryAgain')}
        </Button>
      </div>
    </div>
  );
}
