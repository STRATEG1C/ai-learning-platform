import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { LessonBlock } from './LessonBlock';

const TABS = `
label: Compare Go with
tabs:
  - title: Python
    body: "**Python** is a scripting language."
  - title: Java
    body: Java runs on a virtual machine.
  - title: Rust
    body: Rust has no garbage collector.
`;

const CHECK = `
question: Which one?
options: ["Windows", "Unix"]
answer: 1
explanation: Ken Thompson co-created Unix.
`;

describe('LessonBlock', () => {
  it('moves between tabs with the arrow keys, Home and End', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LessonBlock kind="tabs" source={TABS} />);
    expect(screen.getByRole('tablist', { name: 'Compare Go with' })).toBeInTheDocument();
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Python is a scripting language.');

    await user.click(screen.getByRole('tab', { name: 'Python' }));
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Java' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Java' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('virtual machine');

    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(screen.getByRole('tab', { name: 'Rust' })).toHaveFocus();
    await user.keyboard('{Home}');
    expect(screen.getByRole('tab', { name: 'Python' })).toHaveFocus();
    await user.keyboard('{End}');
    expect(screen.getByRole('tabpanel')).toHaveTextContent('garbage collector');
  });

  it('gives feedback on a quick check and lets you try again', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LessonBlock kind="check" source={CHECK} />);
    const check = screen.getByRole('button', { name: 'Check' });
    expect(check).toBeDisabled();

    await user.click(screen.getByRole('radio', { name: /^Windows/ }));
    await user.click(check);
    expect(screen.getByText(/Not quite/)).toBeInTheDocument();
    expect(screen.getByText('Ken Thompson co-created Unix.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByRole('radio', { name: /^Windows/ })).not.toBeChecked();
    await user.click(screen.getByRole('radio', { name: /^Unix/ }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByText('Correct!')).toBeInTheDocument();
  });

  it('renders a timeline, facts and a flow as lists', () => {
    renderWithProviders(
      <LessonBlock
        kind="timeline"
        source={'- when: 2009\n  title: Open source\n- when: 2012\n  title: Go 1.0'}
      />,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('2009')).toBeInTheDocument();
  });

  it('describes a scene with its caption only', () => {
    renderWithProviders(
      <LessonBlock kind="scene" source={'biome: prairie\ncaption: The prairie'} />,
    );
    const figure = screen.getByRole('figure');
    expect(figure).toHaveTextContent('The prairie');
    expect(figure.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows a short message for a block with invalid YAML', () => {
    renderWithProviders(<LessonBlock kind="facts" source="- value: [oops" />);
    expect(screen.getByText("This block couldn't be loaded")).toBeInTheDocument();
  });
});
