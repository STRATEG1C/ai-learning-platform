import { Star } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import { stars } from './quizMachine';
import styles from './Quiz.module.css';

interface QuizResultsProps {
  correct: number;
  total: number;
  onRetry: () => void;
}

export function QuizResults({ correct, total, onRetry }: QuizResultsProps) {
  const { t } = useTranslation();
  const heading = useRef<HTMLParagraphElement>(null);
  const earned = stars(correct, total);
  const message = earned === 3 ? 'perfect' : earned === 2 ? 'good' : 'retry';

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <div className={styles.card}>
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
      <div className={styles.actions}>
        <Button size="lg" variant="secondary" onClick={onRetry}>
          {t('lesson.quiz.tryAgain')}
        </Button>
      </div>
    </div>
  );
}
