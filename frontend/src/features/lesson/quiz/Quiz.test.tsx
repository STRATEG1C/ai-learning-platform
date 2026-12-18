import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { Quiz } from './Quiz';

// With random() = 0 the two questions are asked in the order [1, 0], so the `len` question,
// written second, comes first. The options of a 3-option question are shown in the order
// [1, 2, 0], and those of a 2-option question in the order [1, 0].
const SOURCE = `
- question: Pick the first letter
  options: ["a", "b"]
  answer: 0
- question: What does \`len("hi")\` return?
  options: ["1", "2", "3"]
  answer: 1
  explanation: "\`len\` counts **characters**."
`;

beforeEach(() => {
  vi.spyOn(Math, 'random').mockReturnValue(0);
});

afterEach(() => {
  vi.restoreAllMocks();
});

// After checking, the name also gets a hidden suffix such as "(Correct answer)".
const option = (name: string) => screen.getByRole('radio', { name: new RegExp(`^${name}\\b`) });

describe('Quiz', () => {
  it('shows one question at a time, questions and options in the shuffled order', () => {
    renderWithProviders(<Quiz source={SOURCE} />);
    expect(screen.getByText('Question 1 of 2')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /len/ })).toBeInTheDocument();
    // Each label is the position number followed by the option text.
    expect(screen.getAllByRole('radio').map((r) => r.closest('label')?.textContent)).toEqual([
      '12',
      '23',
      '31',
    ]);
    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled();
  });

  it('runs through a full attempt: pick, check, feedback, next, results', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    renderWithProviders(<Quiz source={SOURCE} onFinish={onFinish} />);

    // Question 1: a wrong answer first.
    await user.click(option('1'));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByText(/Not quite\. The right answer is:/)).toBeInTheDocument();
    expect(screen.getByText('characters').tagName).toBe('STRONG');
    expect(option('1').closest('label')).toHaveAttribute('data-state', 'wrong');
    expect(option('2').closest('label')).toHaveAttribute('data-state', 'correct');
    // The answer is locked after checking.
    await user.click(option('3'));
    expect(option('1')).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Question 2 of 2')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Pick the first letter' })).toBeInTheDocument();

    // Question 2: the right answer.
    await user.click(option('a'));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByText('Correct!')).toBeInTheDocument();
    expect(onFinish).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'See results' }));

    expect(screen.getByText('You got 1 of 2')).toBeInTheDocument();
    expect(screen.getByText('1 star out of 3')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish).toHaveBeenCalledWith({ correct: 1, total: 2, attempt: 1 });
  });

  it('picks an option with the number keys, by position on screen', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Quiz source={SOURCE} />);
    screen.getAllByRole('radio')[0]?.focus();
    await user.keyboard('3');
    // Position 3 is the option "1" (order [1, 2, 0] shows "2", "3", "1").
    expect(option('1')).toBeChecked();
    expect(screen.getByRole('button', { name: 'Check' })).toBeEnabled();
  });

  it('moves focus to the next question', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Quiz source={SOURCE} />);
    await user.click(option('2'));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Pick the first letter').closest('legend')).toHaveFocus();
  });

  it('lets the learner try again with a new attempt', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    renderWithProviders(<Quiz source={SOURCE} onFinish={onFinish} />);
    for (const [pick, label] of [
      ['2', 'Next'],
      ['a', 'See results'],
    ] as const) {
      await user.click(option(pick));
      await user.click(screen.getByRole('button', { name: 'Check' }));
      await user.click(screen.getByRole('button', { name: label }));
    }
    expect(screen.getByText('You got 2 of 2')).toBeInTheDocument();
    expect(screen.getByText('3 stars out of 3')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Question 1 of 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled();

    await user.click(option('1'));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(option('b'));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    await user.click(screen.getByRole('button', { name: 'See results' }));
    expect(screen.getByText('You got 0 of 2')).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledTimes(2);
    expect(onFinish).toHaveBeenLastCalledWith({ correct: 0, total: 2, attempt: 2 });
  });

  it('shows an error callout for invalid YAML', () => {
    renderWithProviders(<Quiz source={'- question: [oops'} />);
    expect(screen.getByText("This quiz couldn't be loaded")).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('shows an error callout for an invalid quiz schema', () => {
    renderWithProviders(<Quiz source={'- question: Q\n  options: [a, b]\n  answer: 5'} />);
    expect(screen.getByText("This quiz couldn't be loaded")).toBeInTheDocument();
  });
});
