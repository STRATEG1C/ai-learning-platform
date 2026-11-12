import { createContext } from 'react';
import type { QuizResult } from '@/features/lesson/quiz/quizMachine';

/** Lets the page that renders the Markdown hear about finished quiz attempts. */
export const QuizFinishContext = createContext<((result: QuizResult) => void) | undefined>(
  undefined,
);
