import { expect, test, type Page } from '@playwright/test';
import { seedProgress, SOME_PROGRESS } from './helpers';

const LESSON = '/en/python-basics/strings';

async function openLesson(page: Page, width: number) {
  await seedProgress(page, SOME_PROGRESS);
  await page.setViewportSize({ width, height: 800 });
  await page.goto(LESSON);
  await page.getByRole('heading', { level: 1 }).first().waitFor({ state: 'attached' });
  await page.getByRole('navigation', { name: 'On this page' }).waitFor();
  await page.getByRole('heading', { level: 2 }).first().waitFor();
  await page.evaluate(() => document.fonts.ready);
}

/** Boxes of the content panel, the completion card and the table of contents. */
function measure(page: Page) {
  return page.evaluate(() => {
    const panel = document.querySelector('article')?.closest('section');
    const card = panel?.nextElementSibling;
    const nav = document.querySelector('nav[aria-label="On this page"]');
    const rect = (element: Element | null | undefined) => element?.getBoundingClientRect();
    const details = nav?.querySelector('summary');
    return {
      panel: rect(panel),
      card: rect(card),
      toc: rect(nav),
      summaryVisible: details ? getComputedStyle(details).display !== 'none' : false,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    };
  });
}

test.describe('lesson page layout at 1600px (sidebar table of contents)', () => {
  test.beforeEach(async ({ page }) => openLesson(page, 1600));

  test('the table of contents is sticky and fully to the right of the content', async ({
    page,
  }) => {
    const before = await measure(page);
    // Starts level with the top of the content panel.
    expect(Math.abs((before.toc?.top ?? 0) - (before.panel?.top ?? -1))).toBeLessThanOrEqual(1);
    await page.evaluate(() => window.scrollTo(0, 1500));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
    const after = await measure(page);
    expect(after.toc?.top).toBeGreaterThanOrEqual(0);
    expect(after.toc?.top).toBeLessThanOrEqual(200);
    expect(after.toc?.bottom).toBeLessThanOrEqual(800);
    await page.evaluate(() => window.scrollTo(0, 2500));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(2000);
    expect((await measure(page)).toc?.top).toBeCloseTo(after.toc?.top ?? 0, 0);
    expect(after.panel?.right).toBeLessThan(before.toc?.left ?? 0);
    expect(after.summaryVisible).toBe(false);
  });

  test('the content panel is as wide as the completion card', async ({ page }) => {
    const { panel, card, scrollWidth, innerWidth } = await measure(page);
    expect(Math.abs((panel?.width ?? 0) - (card?.width ?? -1))).toBeLessThanOrEqual(1);
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  });

  test('the lesson text fills the content panel', async ({ page }) => {
    const { article, panel } = await page.evaluate(() => {
      const articleElement = document.querySelector('article');
      const panelElement = articleElement?.closest('section');
      const style = panelElement ? getComputedStyle(panelElement) : null;
      const padding = style ? parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) : 0;
      const border = style
        ? parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth)
        : 0;
      return {
        article: articleElement?.getBoundingClientRect().width ?? 0,
        panel: (panelElement?.getBoundingClientRect().width ?? 0) - padding - border,
      };
    });
    expect(article).toBeGreaterThan(0);
    expect(Math.abs(article - panel)).toBeLessThanOrEqual(1);
  });

  test('the highlighted item follows the scroll position, down to the bottom', async ({ page }) => {
    const positions = [0, 700, 1400, 2200, 'bottom'] as const;
    for (const position of positions) {
      await page.evaluate((y) => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        window.scrollTo(0, y === 'bottom' ? max : y);
      }, position);
      await page.waitForTimeout(150); // one or two animation frames
      const { expected, actual } = await page.evaluate(() => {
        const toc = document.querySelector('nav[aria-label="On this page"]');
        const sticky = getComputedStyle(toc as Element).getPropertyValue('--lesson-sticky-top');
        const root = parseFloat(getComputedStyle(document.documentElement).fontSize);
        const threshold =
          (sticky.trim().endsWith('rem') ? parseFloat(sticky) * root : parseFloat(sticky)) + 80;
        const headings = Array.from(document.querySelectorAll('article h2[id], article h3[id]'));
        const atBottom =
          window.scrollY > 0 &&
          window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
        let expectedId = headings[0]?.id ?? null;
        for (const heading of headings) {
          if (heading.getBoundingClientRect().top <= threshold) expectedId = heading.id;
        }
        if (atBottom) expectedId = headings[headings.length - 1]?.id ?? null;
        const current = toc?.querySelector('[aria-current="location"]');
        return { expected: expectedId, actual: current?.getAttribute('href')?.slice(1) ?? null };
      });
      expect(actual, `scroll position ${position}`).toBe(expected);
    }
  });
});

test.describe('lesson page layout at 1440px', () => {
  test('uses the sidebar table of contents', async ({ page }) => {
    await openLesson(page, 1440);
    const m = await measure(page);
    expect(Math.abs((m.panel?.width ?? 0) - (m.card?.width ?? -1))).toBeLessThanOrEqual(1);
    expect(m.toc?.left).toBeGreaterThan(m.panel?.right ?? Infinity);
    expect(m.scrollWidth).toBeLessThanOrEqual(m.innerWidth);
  });
});

test.describe('lesson page layout at 1280px (collapsible table of contents)', () => {
  test.beforeEach(async ({ page }) => openLesson(page, 1280));

  test('shows the collapsible "On this page" and no sidebar', async ({ page }) => {
    const m = await measure(page);
    expect(m.summaryVisible).toBe(true);
    // The block sits above the content, not beside it.
    expect(m.toc?.bottom).toBeLessThanOrEqual(m.panel?.top ?? 0);
    await page.evaluate(() => window.scrollTo(0, 1500));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
    expect((await measure(page)).toc?.bottom).toBeLessThan(0);
  });

  test('the content panel is as wide as the completion card', async ({ page }) => {
    const { panel, card, scrollWidth, innerWidth } = await measure(page);
    expect(Math.abs((panel?.width ?? 0) - (card?.width ?? -1))).toBeLessThanOrEqual(1);
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  });
});
