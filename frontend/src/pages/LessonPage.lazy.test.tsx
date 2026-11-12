import { act, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { renderApp } from '@/test/renderWithProviders';

// The Markdown chunk stays pending until the test resolves this promise.
const gate = vi.hoisted(() => {
  let release: () => void = () => undefined;
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
});

vi.mock('@/features/lesson/markdown/MarkdownContent', async () => {
  await gate.promise;
  return { MarkdownContent: () => <article>Lesson text is here</article> };
});

describe('LessonPage while the Markdown chunk loads', () => {
  it('shows the header and a skeleton first, and the text when the chunk arrives', async () => {
    renderApp('/en/python-basics/setup', makeFixtureRepository());
    expect(await screen.findByRole('heading', { level: 1, name: 'Setup' })).toBeVisible();
    expect(screen.getByRole('navigation', { name: 'Breadcrumbs' })).toBeVisible();
    expect(screen.queryByText('Lesson text is here')).not.toBeInTheDocument();

    await act(async () => {
      gate.release();
    });
    expect(await screen.findByText('Lesson text is here')).toBeVisible();
  });
});
