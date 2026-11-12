import { Check, X } from 'lucide-react';
import { useEffect, useRef, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';
import { VisuallyHidden } from '@/components/VisuallyHidden';
import type { QuizQuestion } from '@/data/schemas';
import { InlineMarkdown } from './InlineMarkdown';
import styles from './Quiz.module.css';

interface QuizQuestionCardProps {
  question: QuizQuestion;
  index: number;
  total: number;
  /** Focus the question text when the card appears (every card except the very first). */
  focusOnMount: boolean;
  /** Option indexes in the order they are shown. */
  order: number[];
  selected: number | null;
  checked: boolean;
  onSelect: (originalIndex: number) => void;
  onCheck: () => void;
  onNext: () => void;
}

export function QuizQuestionCard({
  question,
  index,
  total,
  focusOnMount,
  order,
  selected,
  checked,
  onSelect,
  onCheck,
  onNext,
}: QuizQuestionCardProps) {
  const { t } = useTranslation();
  const legend = useRef<HTMLLegendElement>(null);
  const isLast = index === total - 1;
  const correct = checked && selected === question.answer;
  const answerText = question.options[question.answer] ?? '';

  useEffect(() => {
    if (focusOnMount) legend.current?.focus();
  }, [focusOnMount]);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (checked || event.ctrlKey || event.metaKey || event.altKey) return;
    const position = Number(event.key);
    const original = Number.isInteger(position) ? order[position - 1] : undefined;
    if (original !== undefined) {
      event.preventDefault();
      onSelect(original);
    }
  }

  return (
    // The wrapper only listens for the number keys; the radios inside are the real controls.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={styles.card} onKeyDown={handleKeyDown}>
      <div className={styles.progress}>
        <p className={styles.counter}>{t('lesson.quiz.question', { current: index + 1, total })}</p>
        <ol className={styles.dots} aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <li
              key={i}
              className={styles.dot}
              data-state={i < index ? 'done' : i === index ? 'current' : 'upcoming'}
            />
          ))}
        </ol>
      </div>
      <fieldset className={styles.fieldset}>
        <legend ref={legend} className={styles.legend} tabIndex={-1}>
          <InlineMarkdown text={question.question} />
        </legend>
        <div className={styles.options}>
          {order.map((original, position) => {
            const isSelected = selected === original;
            const isAnswer = original === question.answer;
            const state = checked
              ? isAnswer
                ? 'correct'
                : isSelected
                  ? 'wrong'
                  : 'idle'
              : isSelected
                ? 'selected'
                : 'idle';
            return (
              <label key={original} className={styles.option} data-state={state}>
                <input
                  className={styles.radio}
                  type="radio"
                  name={`quiz-question-${index}`}
                  checked={isSelected}
                  // Once checked, the answer is locked: the change is ignored.
                  onChange={() => onSelect(original)}
                />
                <span className={styles.optionKey} aria-hidden="true">
                  {position + 1}
                </span>
                <span className={styles.optionText}>
                  <InlineMarkdown text={question.options[original] ?? ''} />
                  {state === 'correct' && checked && (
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
        className={styles.feedback}
        data-state={checked ? (correct ? 'correct' : 'wrong') : 'none'}
      >
        {checked && (
          <>
            <p className={styles.verdict}>
              {correct ? (
                t('lesson.quiz.correct')
              ) : (
                <>
                  {t('lesson.quiz.notQuite')} <InlineMarkdown text={answerText} />
                </>
              )}
            </p>
            {question.explanation && (
              <p className={styles.explanation}>
                <InlineMarkdown text={question.explanation} />
              </p>
            )}
          </>
        )}
      </div>
      <div className={styles.actions}>
        {/* One button for both steps, so keyboard focus stays on it after "Check". */}
        <Button
          size="lg"
          onClick={checked ? onNext : onCheck}
          disabled={!checked && selected === null}
        >
          {checked
            ? isLast
              ? t('lesson.quiz.seeResults')
              : t('lesson.quiz.next')
            : t('lesson.quiz.check')}
        </Button>
      </div>
    </div>
  );
}
