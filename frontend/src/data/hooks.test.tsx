import { act, render, screen } from '@testing-library/react';
import { Suspense, type ReactElement } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import type { ContentRepository } from '@/data/contentRepository';
import { ContentRepositoryProvider } from '@/data/ContentRepositoryProvider';
import { cachedPromise, useCatalog } from '@/data/hooks';
import { makeFixtureRepository } from '@/test/fixtureContent';

function FirstCourseTitle() {
  const catalog = useCatalog();
  return <p>{catalog.courses[0]?.title}</p>;
}

/** Renders inside an awaited act(), because the tree suspends on first render. */
async function renderAsync(ui: ReactElement) {
  let view!: ReturnType<typeof render>;
  await act(async () => {
    view = render(ui);
  });
  return view;
}

async function setup(repository: ContentRepository, path: string) {
  const router = createMemoryRouter(
    [
      {
        path: '/:lang',
        element: (
          <Suspense fallback={<p>loading</p>}>
            <FirstCourseTitle />
          </Suspense>
        ),
      },
    ],
    { initialEntries: [path] },
  );
  const view = await renderAsync(
    <ContentRepositoryProvider repository={repository}>
      <RouterProvider router={router} />
    </ContentRepositoryProvider>,
  );
  return { router, ...view };
}

describe('content hooks', () => {
  it('does not call the repository again when the tree re-renders', async () => {
    const repository = makeFixtureRepository();
    const getCatalog = vi.spyOn(repository, 'getCatalog');
    const { rerender } = await setup(repository, '/en');
    expect(await screen.findByText('Python Basics')).toBeInTheDocument();
    rerender(
      <ContentRepositoryProvider repository={repository}>
        <p>unrelated</p>
      </ContentRepositoryProvider>,
    );
    await setup(repository, '/en');
    expect(await screen.findAllByText('Python Basics')).not.toHaveLength(0);
    expect(getCatalog).toHaveBeenCalledTimes(1);
  });

  it('loads the new locale when the language changes', async () => {
    const repository = makeFixtureRepository();
    const getCatalog = vi.spyOn(repository, 'getCatalog');
    const { router } = await setup(repository, '/en');
    expect(await screen.findByText('Python Basics')).toBeInTheDocument();
    await act(() => router.navigate('/uk'));
    expect(await screen.findByText('Основи Python')).toBeInTheDocument();
    expect(getCatalog.mock.calls.map(([locale]) => locale)).toEqual(['en', 'uk']);
  });

  it('forgets a failed load, so the next attempt asks the repository again', async () => {
    const repository = makeFixtureRepository();
    const create = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error('once'))
      .mockResolvedValue('lesson');

    const first = cachedPromise(repository, 'lesson:x', create);
    // The same failing promise is shared while it is the current one.
    expect(cachedPromise(repository, 'lesson:x', create)).toBe(first);
    await expect(first).rejects.toThrow('once');
    await new Promise((resolve) => setTimeout(resolve, 0));

    const second = cachedPromise(repository, 'lesson:x', create);
    expect(second).not.toBe(first);
    await expect(second).resolves.toBe('lesson');
    expect(create).toHaveBeenCalledTimes(2);

    // A successful promise is reused.
    expect(cachedPromise(repository, 'lesson:x', create)).toBe(second);
    expect(create).toHaveBeenCalledTimes(2);
  });
});
