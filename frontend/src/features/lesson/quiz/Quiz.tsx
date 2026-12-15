import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { QuizOutcome } from '@/domain/progress';
import { parseQuiz } from '@/data/quiz';
import type { QuizQuestion } from '@/data/schemas';
import {
  check,
  createQuiz,
  currentQuestion,
  next,
  retry,
  score,
  select,
  type QuizResult,
} from './quizMachine';
import { QuizQuestionCard } from './QuizQuestionCard';
import { QuizResults } from './QuizResults';
import { QUIZ_ELEMENT_ID } from './quizElementId';
import styles from './Quiz.module.css';

export interface QuizProps {
  source: string;
  /** Called once when each attempt finishes. It may return what the attempt changed. */
  onFinish?: (result: QuizResult) => QuizOutcome | undefined;
}

export type { QuizResult };

/** The quiz section's id: the completion card links here (heading ids depend on the language). */

type Parsed = { ok: true; questions: QuizQuestion[] } | { ok: false; message: string };

export function Quiz({ source, onFinish }: QuizProps) {
  const { t } = useTranslation();
  const parsed = useMemo<Parsed>(() => {
    try {
      return { ok: true, questions: parseQuiz(source) };
    } catch (error) {
      return { ok: false, message: error instanceof Error ? error.message : String(error) };
    }
  }, [source]);

  if (!parsed.ok) {
    return (
      <aside className={styles.error} role="note">
        <p>{t('lesson.quiz.loadError')}</p>
        {import.meta.env.DEV && <pre className={styles.errorDetail}>{parsed.message}</pre>}
      </aside>
    );
  }
  // A new source (another lesson) starts a new quiz.
  return <QuizRunner key={source} questions={parsed.questions} onFinish={onFinish} />;
}

function QuizRunner({
  questions,
  onFinish,
}: {
  questions: QuizQuestion[];
  onFinish: QuizProps['onFinish'];
}) {
  const { t } = useTranslation();
  const [state, setState] = useState(() => createQuiz(questions, Math.random));
  const [outcome, setOutcome] = useState<QuizOutcome | undefined>(undefined);

  function advance() {
    const after = next(state);
    setState(after);
    if (after.finished && !state.finished) {
      setOutcome(onFinish?.({ ...score(after, questions), attempt: after.attempt }));
    }
  }

  return (
    <section
      id={QUIZ_ELEMENT_ID}
      tabIndex={-1}
      className={styles.quiz}
      aria-label={t('lesson.quiz.label')}
    >
      {state.finished ? (
        <QuizResults
          key={state.attempt}
          {...score(state, questions)}
          outcome={outcome}
          onRetry={() => {
            setOutcome(undefined);
            setState(retry(state, Math.random));
          }}
        />
      ) : (
        <QuizQuestionCard
          // A new card per question, so focus and feedback start fresh.
          key={`${state.attempt}-${state.current}`}
          question={questions[currentQuestion(state)] as QuizQuestion}
          index={state.current}
          total={questions.length}
          focusOnMount={state.current > 0 || state.attempt > 1}
          order={state.order[currentQuestion(state)] ?? []}
          selected={state.selected}
          checked={state.checked}
          onSelect={(original) => setState(select(state, original))}
          onCheck={() => setState(check(state))}
          onNext={advance}
        />
      )}
    </section>
  );
}
