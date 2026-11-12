import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '@/app/AppProviders';
import { Toc } from './Toc';

const scrollIntoView = vi.fn();
const realRect = Element.prototype.getBoundingClientRect;

beforeEach(() => {
  // Frames run on the next tick, like the real thing (a synchronous stub would break the throttle).
  vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) =>
    window.setTimeout(() => run(0), 0),
  );
  vi.stubGlobal('cancelAnimationFrame', (id: number) => window.clearTimeout(id));
  Element.prototype.scrollIntoView = scrollIntoView;
  scrollIntoView.mockClear();
  setTops({ goal: 50, explanation: 900, indexes: 1500 });
  Element.prototype.getBoundingClientRect = function () {
    const top = tops.get(this.id);
    return top === undefined ? realRect.call(this) : ({ top } as DOMRect);
  };
});

afterEach(() => {
  Element.prototype.getBoundingClientRect = realRect;
  vi.unstubAllGlobals();
});

const tops = new Map<string, number>();

function setTops(next: Record<string, number>) {
  tops.clear();
  for (const [id, top] of Object.entries(next)) tops.set(id, top);
}

async function scrollFrame() {
  await act(async () => {
    window.dispatchEvent(new Event('scroll'));
    await new Promise((resolve) => setTimeout(resolve, 5));
  });
}

function renderToc() {
  const contentRef = createRef<HTMLDivElement>();
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: (
          <>
            <Toc contentRef={contentRef} contentKey="a" />
            <div ref={contentRef}>
              <h2 id="goal">
                <span data-heading-text="">🎯 Goal</span>
                <a href="#goal">#</a>
              </h2>
              <h2 id="explanation">Explanation</h2>
              <h3 id="indexes">Indexes</h3>
              <h4 id="skipped">Not listed</h4>
            </div>
          </>
        ),
      },
    ],
    { initialEntries: ['/en/python-basics/strings'] },
  );
  render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  );
  return router;
}

describe('Toc', () => {
  it('lists the h2 and h3 found in the content, without the anchor "#"', async () => {
    renderToc();
    const nav = await screen.findByRole('navigation', { name: 'On this page' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((a) => a.textContent)).toEqual(['🎯 Goal', 'Explanation', 'Indexes']);
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#goal', '#explanation', '#indexes']);
  });

  it('marks the first heading as current, then follows the scroll position', async () => {
    renderToc();
    const nav = await screen.findByRole('navigation', { name: 'On this page' });
    const [goal, explanation, indexes] = within(nav).getAllByRole('link');
    expect(goal).toHaveAttribute('aria-current', 'location');
    // Scrolled past two headings at once: the last one that reached the top wins.
    setTops({ goal: -900, explanation: -400, indexes: 50 });
    await scrollFrame();
    expect(indexes).toHaveAttribute('aria-current', 'location');
    setTops({ goal: -100, explanation: 400, indexes: 900 });
    await scrollFrame();
    expect(goal).toHaveAttribute('aria-current', 'location');
    expect(explanation).not.toHaveAttribute('aria-current');
  });

  it('scrolls and updates the URL hash on click', async () => {
    const user = userEvent.setup();
    const router = renderToc();
    await user.click(await screen.findByRole('link', { name: 'Indexes' }));
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
    expect(router.state.location.hash).toBe('#indexes');
    expect(router.state.location.pathname).toBe('/en/python-basics/strings');
    expect(screen.getByRole('link', { name: 'Indexes' })).toHaveAttribute(
      'aria-current',
      'location',
    );
  });

  it('scrolls instantly when the user prefers reduced motion', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('reduce'),
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const user = userEvent.setup();
    renderToc();
    await user.click(await screen.findByRole('link', { name: 'Explanation' }));
    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'start' });
  });
});
