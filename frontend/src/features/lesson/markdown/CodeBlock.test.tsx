import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/renderWithProviders';
import { MarkdownContent } from './MarkdownContent';

const body = '```python\n# file: main.py\nprint("hi")\n```';

afterEach(() => {
  vi.useRealTimers();
});

describe('CodeBlock', () => {
  it('shows the filename and removes the filename line from the code', async () => {
    const { container } = renderWithProviders(<MarkdownContent body={body} />);
    expect(await screen.findByText('main.py')).toBeInTheDocument();
    const code = container.querySelector('pre code');
    expect(code?.textContent).toBe('print("hi")\n');
    expect(code?.textContent).not.toContain('file:');
  });

  it('copies the code without the filename line and announces it', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MarkdownContent body={body} />);
    const writeText = vi.spyOn(navigator.clipboard, 'writeText');
    await user.click(await screen.findByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledWith('print("hi")');
    expect(screen.getByRole('status')).toHaveTextContent('Copied!');
    expect(screen.getByRole('button', { name: 'Copied!' })).toBeInTheDocument();
  });

  it('goes back to "Copy" after two seconds', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderWithProviders(<MarkdownContent body={body} />);
    const button = await screen.findByRole('button', { name: 'Copy' });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    await user.click(button);
    expect(screen.getByRole('button', { name: 'Copied!' })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(screen.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
  });

  it('shows an error when the clipboard fails', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MarkdownContent body={body} />);
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await user.click(await screen.findByRole('button', { name: 'Copy' }));
    expect(screen.getByRole('status')).toHaveTextContent("Couldn't copy");
    expect(screen.getByRole('button', { name: "Couldn't copy" })).toBeInTheDocument();
  });
});
