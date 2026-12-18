import { describe, expect, it } from 'vitest';
import type { QuizQuestion } from '@/data/schemas';
import {
  check,
  createQuiz,
  currentQuestion,
  next,
  retry,
  score,
  select,
  stars,
} from './quizMachine';

const questions: QuizQuestion[] = [
  { question: 'Q1', options: ['a', 'b', 'c'], answer: 1 },
  { question: 'Q2', options: ['a', 'b'], answer: 0 },
];

const zero = () => 0;
const nearOne = () => 0.999;

describe('createQuiz', () => {
  it('shuffles every question with the given random function', () => {
    // random() = 0: i=2 swaps 2<->0 -> [2,1,0]; i=1 swaps 1<->0 -> [1,2,0].
    expect(createQuiz(questions, zero).order).toEqual([
      [1, 2, 0],
      [1, 0],
    ]);
    // random() ~ 1 always swaps an index with itself, so the order stays as it is.
    expect(createQuiz(questions, nearOne).order).toEqual([
      [0, 1, 2],
      [0, 1],
    ]);
  });

  it('asks the questions in a shuffled order', () => {
    // random() = 0 with two questions: i=1 swaps 1<->0 -> [1, 0].
    expect(createQuiz(questions, zero).questionOrder).toEqual([1, 0]);
    expect(createQuiz(questions, nearOne).questionOrder).toEqual([0, 1]);
    expect(currentQuestion(createQuiz(questions, zero))).toBe(1);
  });

  it('starts at the first question, unchecked', () => {
    expect(createQuiz(questions, zero)).toMatchObject({
      attempt: 1,
      current: 0,
      selected: null,
      checked: false,
      finished: false,
      answers: [null, null],
    });
  });

  it('always yields a permutation', () => {
    let seed = 7;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const state = createQuiz(
      [{ question: 'Q', options: ['a', 'b', 'c', 'd', 'e'], answer: 0 }],
      random,
    );
    expect([...(state.order[0] ?? [])].sort()).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('quiz flow', () => {
  it('select -> check -> next moves through the questions, then finishes', () => {
    // The order is [1, 0]: Q2 is asked first, and answers are kept by the original question.
    let state = createQuiz(questions, zero);
    state = select(state, 1);
    expect(state.selected).toBe(1);
    state = check(state);
    expect(state.checked).toBe(true);
    expect(state.answers).toEqual([null, 1]);
    state = next(state);
    expect(state).toMatchObject({ current: 1, selected: null, checked: false, finished: false });
    expect(currentQuestion(state)).toBe(0);
    state = check(select(state, 2));
    expect(state.answers).toEqual([2, 1]);
    state = next(state);
    expect(state.finished).toBe(true);
  });

  it('cannot check without a selection or move on without checking', () => {
    const state = createQuiz(questions, zero);
    expect(check(state)).toBe(state);
    expect(next(select(state, 1))).toEqual(select(state, 1));
  });

  it('keeps the checked answer: select does nothing after check', () => {
    const checked = check(select(createQuiz(questions, zero), 1));
    expect(select(checked, 2)).toBe(checked);
  });

  it('ignores an option index that does not exist', () => {
    const state = createQuiz(questions, zero);
    expect(select(state, 9)).toBe(state);
  });

  it('keeps the order fixed during an attempt', () => {
    const start = createQuiz(questions, zero);
    const later = next(check(select(start, 1)));
    expect(later.order).toBe(start.order);
    expect(later.questionOrder).toBe(start.questionOrder);
  });
});

describe('retry', () => {
  it('starts a new attempt with a new shuffle and cleared answers', () => {
    const finished = next(check(select(next(check(select(createQuiz(questions, nearOne), 1))), 0)));
    expect(finished.finished).toBe(true);
    const again = retry(finished, zero);
    expect(again).toMatchObject({
      attempt: 2,
      current: 0,
      selected: null,
      checked: false,
      finished: false,
      answers: [null, null],
    });
    expect(again.order).toEqual([
      [1, 2, 0],
      [1, 0],
    ]);
    expect(again.order).not.toEqual(finished.order);
    expect(again.questionOrder).toEqual([1, 0]);
    expect(again.questionOrder).not.toEqual(finished.questionOrder);
  });
});

describe('score and stars', () => {
  it('counts answers that match the original answer index', () => {
    const state = {
      ...createQuiz(questions, zero),
      answers: [1, 1],
    };
    expect(score(state, questions)).toEqual({ correct: 1, total: 2 });
    expect(score({ ...state, answers: [1, 0] }, questions)).toEqual({ correct: 2, total: 2 });
    expect(score({ ...state, answers: [null, null] }, questions)).toEqual({ correct: 0, total: 2 });
  });

  it('gives stars by threshold', () => {
    expect(stars(3, 3)).toBe(3);
    expect(stars(2, 3)).toBe(2); // 67%
    expect(stars(3, 5)).toBe(2); // exactly 60%
    expect(stars(1, 3)).toBe(1);
    expect(stars(0, 3)).toBe(1);
    expect(stars(2, 5)).toBe(1); // 40%
  });
});
