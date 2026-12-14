import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AppProviders } from '@/app/AppProviders';
import { i18n } from '@/i18n';
import { MapView } from './MapView';
import { setIntersection } from '@/test/intersectionObserver';
import { setHoverCapable } from '@/test/matchMedia';
import { makeFixtureRepository } from '@/test/fixtureContent';
import { setObservedWidth } from '@/test/resizeObserver';
import { seedProgress } from '@/test/seedProgress';

const repository = () => makeFixtureRepository({ withBoss: true });
const perfect = { correct: 3, total: 3 };

/**
 * The map of every course on its own page; lesson links lead to a stand-in route. The tree
 * suspends on first render, so it renders inside an awaited act().
 */
async function renderMap(path: string) {
  const router = createMemoryRouter(
    [
      {
        path: '/:lang',
        element: (
          <Suspense fallback={null}>
            <MapView />
          </Suspense>
        ),
      },
      { path: '/:lang/*', element: <p>Elsewhere</p> },
    ],
    { initialEntries: [path] },
  );
  let view!: ReturnType<typeof render>;
  await act(async () => {
    view = render(
      <AppProviders contentRepository={repository()}>
        <RouterProvider router={router} />
      </AppProviders>,
    );
  });
  return { router, ...view };
}

async function openMap() {
  const view = await renderMap('/en');
  await screen.findByRole('heading', { level: 2, name: 'Course map' });
  await screen.findByRole('heading', { level: 3, name: 'Python Basics' });
  return view;
}

const mapRegion = () => screen.getByRole('region', { name: 'Course map' });
/** A node is a link (mouse) or a button (touch). */
const node = (name: RegExp) =>
  within(mapRegion()).queryByRole('link', { name }) ??
  within(mapRegion()).getByRole('button', { name });
const lessonLinks = () =>
  within(mapRegion())
    .getAllByRole('link')
    .filter((a) => /^\/en\/[^/]+\/[^/]+$/.test(a.getAttribute('href') ?? ''));

describe('MapView structure', () => {
  it('has one banner per course and one node per lesson, in course order', async () => {
    seedProgress({ quiz: { '1.01': perfect, '2.01': perfect } });
    await openMap();
    const titles = within(mapRegion())
      .getAllByRole('heading', { level: 3 })
      .map((h) => h.textContent);
    expect(titles).toEqual(['Python Basics', 'MySQL Basics']);
    expect(lessonLinks().map((a) => a.getAttribute('href'))).toEqual([
      '/en/python-basics/setup',
      '/en/python-basics/variables',
      '/en/mysql-basics/intro',
      '/en/mysql-basics/boss',
    ]);
  });

  it('shows a locked lesson as a lock, not a link, until the one before it is completed', async () => {
    await openMap();
    expect(lessonLinks().map((a) => a.getAttribute('href'))).toEqual([
      '/en/python-basics/setup',
      '/en/mysql-basics/intro',
    ]);
    expect(
      within(mapRegion()).getByRole('img', { name: /Lesson 1\.02: Variables.*Locked/ }),
    ).toBeVisible();
  });

  it('lists the courses, and the nodes of each course, as lists', async () => {
    await openMap();
    const courses = within(mapRegion()).getAllByRole('listitem', {
      // Course items contain a heading; node items contain a node.
      name: '',
    });
    expect(courses.length).toBeGreaterThanOrEqual(2);
    expect(within(mapRegion()).getAllByRole('list').length).toBeGreaterThanOrEqual(3);
  });

  it('gives each banner its progress and a link to the course page', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    await openMap();
    const bars = within(mapRegion()).getAllByRole('progressbar', { name: 'Course progress' });
    expect(bars[0]).toHaveAttribute('aria-valuenow', '1');
    expect(bars[0]).toHaveAttribute('aria-valuemax', '2');
    expect(bars[0]).toHaveAttribute('aria-valuetext', '1 / 2 completed');
    const links = within(mapRegion()).getAllByRole('link', { name: /Open course page/ });
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/en/python-basics',
      '/en/mysql-basics',
    ]);
  });

  it('shows exactly one "You are here" marker, on the first lesson that is not completed', async () => {
    seedProgress({ quiz: { '1.01': perfect } });
    await openMap();
    expect(screen.getAllByText('You are here')).toHaveLength(1);
    expect(node(/Lesson 1\.02/)).toHaveAttribute('aria-current', 'step');
    expect(node(/Lesson 1\.01/)).not.toHaveAttribute('aria-current');
  });

  it('has no marker when everything is completed', async () => {
    seedProgress({
      quiz: { '1.01': perfect, '1.02': perfect, '2.01': perfect },
      bosses: { '2.B': true },
    });
    await openMap();
    expect(screen.queryByText('You are here')).not.toBeInTheDocument();
    expect(within(mapRegion()).queryAllByRole('link', { current: 'step' })).toHaveLength(0);
  });

  it('marks the status of every node', async () => {
    seedProgress({ quiz: { '1.01': perfect, '1.02': { correct: 1, total: 3 } } });
    await openMap();
    expect(node(/Lesson 1\.01/)).toHaveAttribute('data-status', 'completed');
    expect(node(/Lesson 1\.02/)).toHaveAttribute('data-status', 'in-progress');
    expect(node(/Lesson 2\.01/)).toHaveAttribute('data-status', 'new');
  });

  it('names each node with the full lesson, and the name contains its visible number (WCAG 2.5.3)', async () => {
    seedProgress({ quiz: { '1.02': { correct: 1, total: 3 }, '2.01': perfect } });
    await openMap();
    const names = ['1.01', '1.02', '2.B'].map((id) =>
      node(new RegExp(`${id.replace('.', '\\.')}:`)).getAttribute('aria-label'),
    );
    expect(names[0]).toBe('Lesson 1.01: Setup, Not started, 40 XP');
    expect(names[1]).toBe('Lesson 1.02: Variables, In progress, 1 of 3, 15 of 45 XP');
    expect(names[2]).toBe('Boss level 2.B: Schema boss, Not started, 200 XP');
    // The visible face text is the two-digit order ("02" for 1.02); the name has it.
    expect(names[1]).toContain('02');
  });

  it('shows the lesson title under each node, not the id', async () => {
    await openMap();
    for (const title of ['Setup', 'Variables', 'Intro', 'Schema boss']) {
      expect(within(mapRegion()).getByText(title)).toBeInTheDocument();
    }
    expect(within(mapRegion()).queryByText('1.01')).not.toBeInTheDocument();
    expect(within(mapRegion()).queryByText('2.B')).not.toBeInTheDocument();
  });

  it('shows the English title for a lesson with no translation', async () => {
    await i18n.changeLanguage('uk');
    await renderMap('/uk');
    await screen.findByRole('heading', { level: 3, name: 'Основи Python' });
    const map = screen.getByRole('region', { name: 'Карта курсу' });
    // 1.01 has a Ukrainian translation; 1.02 does not.
    expect(within(map).getByText('Налаштування')).toBeInTheDocument();
    expect(within(map).getByText('Variables')).toBeInTheDocument();
  });
});

describe('MapView with a mouse', () => {
  it('uses links to the lessons', async () => {
    await openMap();
    expect(within(mapRegion()).queryAllByRole('button', { name: /Lesson/ })).toHaveLength(0);
    expect(node(/Lesson 1\.01/)).toHaveAttribute('href', '/en/python-basics/setup');
  });

  it('shows a tooltip on keyboard focus and hides it on Escape', async () => {
    const user = userEvent.setup();
    seedProgress({ quiz: { '1.01': { correct: 2, total: 3 } } });
    await openMap();
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    const link = node(/Lesson 1\.01/);
    act(() => link.focus());

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('Setup');
    expect(tooltip).toHaveTextContent('Summary of Setup');
    expect(tooltip).toHaveTextContent('30 min');
    expect(tooltip).toHaveTextContent('27 / 40 XP');
    expect(tooltip).toHaveTextContent('In progress · 2/3');
    expect(link).toHaveAttribute('aria-describedby', tooltip.id);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(link).not.toHaveAttribute('aria-describedby');
    expect(link).toHaveFocus();
  });

  it('hides the tooltip on blur', async () => {
    await openMap();
    const link = node(/Lesson 1\.01/);
    act(() => link.focus());
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    act(() => link.blur());
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('shows a tooltip on hover and hides it when the mouse leaves', async () => {
    const user = userEvent.setup();
    seedProgress({ quiz: { '1.01': perfect } });
    await openMap();
    await user.hover(node(/Lesson 1\.02/));
    expect(screen.getByRole('tooltip')).toHaveTextContent('Variables');
    await user.unhover(node(/Lesson 1\.02/));
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('shows only one tooltip at a time', async () => {
    const user = userEvent.setup();
    seedProgress({ quiz: { '1.01': perfect } });
    await openMap();
    await user.hover(node(/Lesson 1\.01/));
    await user.hover(node(/Lesson 1\.02/));
    expect(screen.getAllByRole('tooltip')).toHaveLength(1);
    expect(screen.getByRole('tooltip')).toHaveTextContent('Variables');
  });

  it('does not put a link in the tooltip', async () => {
    await openMap();
    act(() => node(/Lesson 1\.01/).focus());
    expect(within(screen.getByRole('tooltip')).queryByRole('link')).not.toBeInTheDocument();
  });

  it('opens the lesson from the node', async () => {
    const user = userEvent.setup();
    seedProgress({ quiz: { '1.01': perfect } });
    const { router } = await openMap();
    await user.click(node(/Lesson 1\.02/));
    await waitFor(() => expect(router.state.location.pathname).toBe('/en/python-basics/variables'));
  });
});

describe('MapView on a touch device', () => {
  async function openTouchMap() {
    setHoverCapable(false);
    return openMap();
  }

  it('uses buttons that are collapsed at first', async () => {
    await openTouchMap();
    expect(within(mapRegion()).queryAllByRole('link', { name: /Lesson/ })).toHaveLength(0);
    const button = node(/Lesson 1\.01/);
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).not.toHaveAttribute('aria-controls');
  });

  it('opens a card with the details and an "Open lesson" link, and moves focus to it', async () => {
    const user = userEvent.setup();
    await openTouchMap();
    const button = node(/Lesson 1\.01/);
    await user.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    const card = screen.getByRole('group', { name: 'Lesson 1.01: Setup' });
    expect(button).toHaveAttribute('aria-controls', card.id);
    expect(card).toHaveTextContent('Summary of Setup');
    const link = within(card).getByRole('link', { name: 'Open lesson' });
    expect(link).toHaveAttribute('href', '/en/python-basics/setup');
    expect(link).toHaveFocus();
  });

  it('says "Open boss level" for a boss', async () => {
    const user = userEvent.setup();
    seedProgress({ quiz: { '2.01': perfect } });
    await openTouchMap();
    await user.click(node(/Boss level 2\.B/));
    expect(screen.getByRole('link', { name: 'Open boss level' })).toHaveAttribute(
      'href',
      '/en/mysql-basics/boss',
    );
  });

  it('closes on a tap outside', async () => {
    const user = userEvent.setup();
    await openTouchMap();
    await user.click(node(/Lesson 1\.01/));
    expect(screen.getByRole('group', { name: /Lesson 1\.01/ })).toBeInTheDocument();
    await user.click(document.body);
    expect(screen.queryByRole('group', { name: /Lesson 1\.01/ })).not.toBeInTheDocument();
    expect(node(/Lesson 1\.01/)).toHaveAttribute('aria-expanded', 'false');
  });

  it('stays open on a tap inside the card', async () => {
    const user = userEvent.setup();
    await openTouchMap();
    await user.click(node(/Lesson 1\.01/));
    await user.click(screen.getByText('Summary of Setup'));
    expect(screen.getByRole('group', { name: /Lesson 1\.01/ })).toBeInTheDocument();
  });

  it('switches the card when another node is tapped', async () => {
    const user = userEvent.setup();
    seedProgress({ quiz: { '1.01': perfect } });
    await openTouchMap();
    await user.click(node(/Lesson 1\.01/));
    await user.click(node(/Lesson 1\.02/));
    expect(screen.getAllByRole('group')).toHaveLength(1);
    expect(screen.getByRole('group', { name: /Lesson 1\.02/ })).toBeInTheDocument();
    expect(node(/Lesson 1\.01/)).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes on a second tap on the same node', async () => {
    const user = userEvent.setup();
    await openTouchMap();
    await user.click(node(/Lesson 1\.01/));
    await user.click(node(/Lesson 1\.01/));
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });

  it('closes on Escape and gives focus back to the node', async () => {
    const user = userEvent.setup();
    await openTouchMap();
    const button = node(/Lesson 1\.01/);
    await user.click(button);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
    expect(button).toHaveFocus();
  });

  it('does not navigate when a node is tapped', async () => {
    const user = userEvent.setup();
    const { router } = await openTouchMap();
    await user.click(node(/Lesson 1\.01/));
    expect(router.state.location.pathname).toBe('/en');
  });
});

describe('MapView scrolling', () => {
  const currentNode = () => document.querySelector<HTMLElement>('[data-current="true"]');

  it('does not show the floating button while the current node is on screen', async () => {
    await openMap();
    expect(screen.queryByRole('button', { name: 'Back to your lesson' })).not.toBeInTheDocument();
    act(() => {
      const el = currentNode();
      if (el) setIntersection(el, { isIntersecting: true });
    });
    expect(screen.queryByRole('button', { name: 'Back to your lesson' })).not.toBeInTheDocument();
  });

  it('shows it, with an arrow up, when the node is above the screen', async () => {
    await openMap();
    act(() => {
      const el = currentNode();
      if (el) setIntersection(el, { isIntersecting: false, top: -400 });
    });
    const button = screen.getByRole('button', { name: 'Back to your lesson' });
    expect(button).toHaveAttribute('data-direction', 'up');
  });

  it('shows it, with an arrow down, when the node is below the screen', async () => {
    await openMap();
    act(() => {
      const el = currentNode();
      if (el) setIntersection(el, { isIntersecting: false, top: 2000 });
    });
    expect(screen.getByRole('button', { name: 'Back to your lesson' })).toHaveAttribute(
      'data-direction',
      'down',
    );
  });

  it('scrolls to the node and focuses it when clicked, and goes away when it is visible', async () => {
    const user = userEvent.setup();
    await openMap();
    const el = currentNode();
    if (!el) throw new Error('no current node');
    act(() => setIntersection(el, { isIntersecting: false, top: -400 }));
    vi.mocked(Element.prototype.scrollIntoView).mockClear();

    await user.click(screen.getByRole('button', { name: 'Back to your lesson' }));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith(
      expect.objectContaining({ block: 'center' }),
    );
    expect(el).toHaveFocus();

    act(() => setIntersection(el, { isIntersecting: true }));
    expect(screen.queryByRole('button', { name: 'Back to your lesson' })).not.toBeInTheDocument();
  });

  it('has no floating button without a current lesson', async () => {
    seedProgress({
      quiz: { '1.01': perfect, '1.02': perfect, '2.01': perfect },
      bosses: { '2.B': true },
    });
    await openMap();
    expect(document.querySelector('[data-current="true"]')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Back to your lesson' })).not.toBeInTheDocument();
  });

  it('does not scroll on load when the current node is on screen', async () => {
    vi.mocked(Element.prototype.scrollIntoView).mockClear();
    await openMap();
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
  });

  it('scrolls the current node into view on load when it is off screen', async () => {
    vi.mocked(Element.prototype.scrollIntoView).mockClear();
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function rect() {
      return this.matches('[data-current="true"]')
        ? ({ top: 3000, bottom: 3052, left: 0, right: 52, width: 52, height: 52 } as DOMRect)
        : original.call(this);
    };
    try {
      await openMap();
    } finally {
      Element.prototype.getBoundingClientRect = original;
    }
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
      block: 'center',
      behavior: 'smooth',
    });
  });
});

describe('MapView sizing', () => {
  it('draws the art at the width of its container and the projected height', async () => {
    await openMap();
    const svg = mapRegion().querySelector('svg[aria-hidden="true"]');
    expect(svg).toHaveAttribute('width', '880');
    // Fixture: 1400 + 1200 units, sy capped at 0.8.
    expect(Number(svg?.getAttribute('height'))).toBeCloseTo(2600 * 0.8, 5);
  });

  it('stretches vertically and keeps the width on a narrow container', async () => {
    setObservedWidth(320);
    await openMap();
    const svg = mapRegion().querySelector('svg[aria-hidden="true"]');
    expect(svg).toHaveAttribute('width', '320');
    expect(Number(svg?.getAttribute('height'))).toBeCloseTo(2600 * 0.55, 5);
  });

  it('lays out again when the width changes', async () => {
    await openMap();
    act(() => setObservedWidth(500));
    expect(mapRegion().querySelector('svg')).toHaveAttribute('width', '500');
  });

  it('hides the art from assistive technology', async () => {
    await openMap();
    expect(mapRegion().querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(mapRegion().querySelector('svg')).toHaveAttribute('focusable', 'false');
  });

  it('draws one route piece per pair of lessons, solid only between completed lessons', async () => {
    seedProgress({ quiz: { '1.01': perfect, '1.02': perfect } });
    await openMap();
    const lines = [...mapRegion().querySelectorAll('path[data-done]')];
    expect(lines).toHaveLength(3);
    expect(lines.map((p) => p.getAttribute('data-done'))).toEqual(['true', 'false', 'false']);
    // The piece into the current lesson (2.01) moves.
    expect(lines.map((p) => p.getAttribute('data-to-current'))).toEqual(['false', 'true', 'false']);
  });
});
