import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { seedProgress, SOME_PROGRESS } from './helpers';

const PAGES: Array<{ name: string; path: string; drawer?: boolean }> = [
  { name: 'world map', path: '/en' },
  { name: 'course page', path: '/en/python-basics' },
  { name: 'lesson page', path: '/en/python-basics/strings' },
  { name: 'settings', path: '/en/settings' },
  { name: 'profile', path: '/en/profile' },
  { name: 'course drawer on a tablet', path: '/en/python-basics/strings', drawer: true },
];

for (const colorScheme of ['light', 'dark'] as const) {
  for (const { name, path, drawer } of PAGES) {
    test(`${name} (${path}) has no serious or critical axe violations in the ${colorScheme} theme`, async ({
      page,
    }) => {
      // Some progress, so the statuses, the profile stats and the badges are on the page too.
      await seedProgress(page, SOME_PROGRESS);
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      if (drawer) await page.setViewportSize({ width: 800, height: 900 });
      await page.goto(path);
      await page.getByRole('heading', { level: 1 }).first().waitFor({ state: 'attached' });
      if (drawer) {
        await page.getByRole('button', { name: 'Open the course menu' }).click();
        await page.getByRole('dialog', { name: 'Courses' }).getByRole('link').first().waitFor();
      }
      await page.evaluate(() => document.fonts.ready);
      await page.waitForLoadState('networkidle');

      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const blocking = violations.filter(
        (violation) => violation.impact === 'serious' || violation.impact === 'critical',
      );
      const report = blocking.map(
        (violation) =>
          `${violation.id} (${violation.impact}): ${violation.help}\n` +
          violation.nodes.map((node) => `    ${node.target.join(' ')}`).join('\n'),
      );
      // The message lists the rule ids and targets; a count keeps the failure output short.
      expect(blocking.length, `\n${report.join('\n')}\n`).toBe(0);
    });
  }
}
