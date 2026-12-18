import type { QuizQuestion } from '@/data/schemas';

export interface QuizState {
  /** 1 for the first attempt. */
  attempt: number;
  /** Original question indexes in the order they are asked, fixed for this attempt. */
  questionOrder: number[];
  /** Shuffled option indexes per original question, fixed for this attempt. */
  order: number[][];
  /** Position in `questionOrder`: 0 for the first question asked. */
  current: number;
  /** Original option index the learner picked. */
  selected: number | null;
  /** True while the feedback is showing. */
  checked: boolean;
  /** Original option index chosen per original question. */
  answers: Array<number | null>;
  finished: boolean;
}

export interface QuizResult {
  correct: number;
  total: number;
  attempt: number;
}

/** Fisher–Yates shuffle of 0..length-1 using the given random function. */
function shuffledIndexes(length: number, random: () => number): number[] {
  const indexes = Array.from({ length }, (_, i) => i);
  for (let i = indexes.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const a = indexes[i];
    const b = indexes[j];
    if (a === undefined || b === undefined) continue;
    indexes[i] = b;
    indexes[j] = a;
  }
  return indexes;
}

function start(optionCounts: number[], random: () => number, attempt: number): QuizState {
  return {
    attempt,
    questionOrder: shuffledIndexes(optionCounts.length, random),
    order: optionCounts.map((count) => shuffledIndexes(count, random)),
    current: 0,
    selected: null,
    checked: false,
    answers: optionCounts.map(() => null),
    finished: false,
  };
}

export function createQuiz(questions: QuizQuestion[], random: () => number): QuizState {
  return start(
    questions.map((q) => q.options.length),
    random,
    1,
  );
}

/** The original index of the question being asked. */
export function currentQuestion(state: QuizState): number {
  return state.questionOrder[state.current] ?? 0;
}

export function select(state: QuizState, originalIndex: number): QuizState {
  if (state.checked || state.finished) return state;
  if (!state.order[currentQuestion(state)]?.includes(originalIndex)) return state;
  return { ...state, selected: originalIndex };
}

export function check(state: QuizState): QuizState {
  if (state.checked || state.finished || state.selected === null) return state;
  const answers = [...state.answers];
  answers[currentQuestion(state)] = state.selected;
  return { ...state, checked: true, answers };
}

export function next(state: QuizState): QuizState {
  if (!state.checked || state.finished) return state;
  if (state.current >= state.order.length - 1) return { ...state, finished: true };
  return { ...state, current: state.current + 1, selected: null, checked: false };
}

/** A new attempt: questions and options shuffled again, answers cleared. */
export function retry(state: QuizState, random: () => number): QuizState {
  return start(
    state.order.map((order) => order.length),
    random,
    state.attempt + 1,
  );
}

export function score(
  state: QuizState,
  questions: QuizQuestion[],
): { correct: number; total: number } {
  const correct = questions.filter((q, i) => state.answers[i] === q.answer).length;
  return { correct, total: questions.length };
}

/** 3 = all correct, 2 = at least 60%, otherwise 1. */
export function stars(correct: number, total: number): 1 | 2 | 3 {
  if (total > 0 && correct === total) return 3;
  if (total > 0 && correct / total >= 0.6) return 2;
  return 1;
}
