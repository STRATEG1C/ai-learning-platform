import { expect, test } from '@playwright/test';
import { seedProgress, SOME_PROGRESS } from './helpers';

const WIDTHS = [320, 375, 768, 1280, 1440, 1600];

const ROUTES: Array<{ name: string; path: string }> = [
  { name: 'map', path: '/en?view=map' },
  { name: 'list view', path: '/en?view=list' },
  { name: 'section page', path: '/en/python-basics' },
  { name: 'lesson page', path: '/en/python-basics/strings-and-f-strings' },
  { name: 'settings', path: '/en/settings' },
  { name: 'profile', path: '/en/profile' },
  { name: 'lesson page in Ukrainian', path: '/uk/python-basics/setup' },
  { name: '404', path: '/en/this/path/does/not/exist' },
];

for (const width of WIDTHS) {
  for (const withProgress of [false, true]) {
    for (const route of ROUTES) {
      const state = withProgress ? 'with progress' : 'without progress';
      test(`${route.name} (${route.path}) has no horizontal overflow at ${width}px, ${state}`, async ({
        page,
      }) => {
        if (withProgress) await seedProgress(page, SOME_PROGRESS);
        await page.setViewportSize({ width, height: 800 });
        await page.goto(route.path);
        await page.getByRole('heading', { level: 1 }).first().waitFor();
        // Let lazy chunks, fonts and the map's width measurement settle.
        await page.evaluate(() => document.fonts.ready);
        await page.waitForLoadState('networkidle');

        const { scrollWidth, innerWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(
          scrollWidth,
          `scrollWidth ${scrollWidth} > innerWidth ${innerWidth}`,
        ).toBeLessThanOrEqual(innerWidth);
      });
    }
  }
}
