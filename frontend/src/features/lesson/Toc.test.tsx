import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProviders } from '@/app/AppProviders';
import { Toc } from './Toc';

type ObserverCallback = (entries: Array<Partial<IntersectionObserverEntry>>) => void;
let callback: ObserverCallback | undefined;
const observed: Element[] = [];

class FakeIntersectionObserver {
  constructor(cb: ObserverCallback) {
    callback = cb;
  }
  observe(element: Element) {
    observed.push(element);
  }
  disconnect() {}
  unobserve() {}
  takeRecords() {
    return [];
  }
}

const scrollIntoView = vi.fn();

beforeEach(() => {
  observed.length = 0;
  callback = undefined;
  vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  Element.prototype.scrollIntoView = scrollIntoView;
  scrollIntoView.mockClear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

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

  it('marks the first heading as current, then follows the observer', async () => {
    renderToc();
    const nav = await screen.findByRole('navigation', { name: 'On this page' });
    const [goal, explanation] = within(nav).getAllByRole('link');
    expect(goal).toHaveAttribute('aria-current', 'location');
    const target = observed.find((el) => el.id === 'explanation');
    act(() => {
      callback?.([{ target, isIntersecting: true }]);
    });
    expect(explanation).toHaveAttribute('aria-current', 'location');
    expect(goal).not.toHaveAttribute('aria-current');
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
