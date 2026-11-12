import { createContext } from 'react';
import type { QuizOutcome } from '@/domain/progress';
import type { QuizResult } from '@/features/lesson/quiz/quizMachine';

/**
 * Lets the page that renders the Markdown hear about finished quiz attempts. It returns what
 * the attempt changed, so the results card can say so.
 */
export const QuizFinishContext = createContext<
  ((result: QuizResult) => QuizOutcome | undefined) | undefined
>(undefined);
