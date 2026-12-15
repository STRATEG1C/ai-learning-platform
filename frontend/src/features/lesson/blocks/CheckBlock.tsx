import { Check, Lightbulb, X } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import type { BlockData } from '@/data/blocks';
import { InlineMarkdown } from '@/features/lesson/quiz/InlineMarkdown';
import quiz from '@/features/lesson/quiz/Quiz.module.css';
import styles from './blocks.module.css';

/**
 * One question inside the explanation, with instant feedback. It isn't scored: only the quiz
 * at the end of the lesson counts. "Try again" clears the answer.
 */
export function CheckBlock({ question }: { question: BlockData['check'] }) {
  const { t } = useTranslation();
  const name = useId();
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const correct = checked && selected === question.answer;

  return (
    <div className={styles.check}>
      <p className={styles.checkLabel}>
        <Lightbulb size={18} aria-hidden="true" />
        {t('lesson.blocks.quickCheck')}
      </p>
      <fieldset className={quiz.fieldset}>
        <legend className={quiz.legend}>
          <InlineMarkdown text={question.question} />
        </legend>
        <div className={quiz.options}>
          {question.options.map((option, i) => {
            const isSelected = selected === i;
            const state = checked
              ? i === question.answer
                ? 'correct'
                : isSelected
                  ? 'wrong'
                  : 'idle'
              : isSelected
                ? 'selected'
                : 'idle';
            return (
              <label key={i} className={quiz.option} data-state={state}>
                <input
                  className={quiz.radio}
                  type="radio"
                  name={name}
                  checked={isSelected}
                  onChange={() => {
                    if (!checked) setSelected(i);
                  }}
                />
                <span className={quiz.optionKey} aria-hidden="true">
                  {i + 1}
                </span>
                <span className={quiz.optionText}>
                  <InlineMarkdown text={option} />
                  {state === 'correct' && (
                    <VisuallyHidden> ({t('lesson.quiz.rightAnswer')})</VisuallyHidden>
                  )}
                  {state === 'wrong' && (
                    <VisuallyHidden> ({t('lesson.quiz.yourAnswerWrong')})</VisuallyHidden>
                  )}
                </span>
                {state === 'correct' && <Check size={22} aria-hidden="true" />}
                {state === 'wrong' && <X size={22} aria-hidden="true" />}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div
        aria-live="polite"
        className={quiz.feedback}
        data-state={checked ? (correct ? 'correct' : 'wrong') : 'none'}
      >
        {checked && (
          <>
            <p className={quiz.verdict}>
              {correct ? (
                t('lesson.quiz.correct')
              ) : (
                <>
                  {t('lesson.quiz.notQuite')}{' '}
                  <InlineMarkdown text={question.options[question.answer] ?? ''} />
                </>
              )}
            </p>
            {question.explanation && (
              <p className={quiz.explanation}>
                <InlineMarkdown text={question.explanation} />
              </p>
            )}
          </>
        )}
      </div>
      <div className={styles.checkActions}>
        {checked ? (
          <Button
            variant="secondary"
            onClick={() => {
              setSelected(null);
              setChecked(false);
            }}
          >
            {t('lesson.quiz.tryAgain')}
          </Button>
        ) : (
          <Button onClick={() => setChecked(true)} disabled={selected === null}>
            {t('lesson.quiz.check')}
          </Button>
        )}
      </div>
    </div>
  );
}
