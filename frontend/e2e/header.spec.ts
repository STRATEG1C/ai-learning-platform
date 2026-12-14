import { expect, test } from '@playwright/test';
import { seedProgress, SOME_PROGRESS } from './helpers';

// The desktop header is tightest just above the phone breakpoint (768px) and just below the
// desktop one (1023px). The real content can't reach 5-digit XP, so the chip text is replaced.
const SINGLE_ROW_MAX_HEIGHT = 80;

for (const lang of ['en', 'uk']) {
  for (const width of [768, 1023]) {
    test(`the header stays on one row inside the screen at ${width}px in ${lang} with 5-digit XP`, async ({
      page,
    }) => {
      await seedProgress(page, SOME_PROGRESS);
      await page.setViewportSize({ width, height: 700 });
      await page.goto(`/${lang}`);
      await page.getByRole('heading', { level: 1 }).first().waitFor({ state: 'attached' });
      await page.evaluate(() => document.fonts.ready);

      const chip = page.locator('header a[href$="/profile"][aria-label]');
      await chip.evaluate((element) => {
        const [xp, level] = Array.from(element.querySelectorAll('span'));
        if (xp) xp.textContent = '12345 XP';
        if (level) level.textContent = (level.textContent ?? '').replace(/\d+/, '12');
      });
      await expect(chip).toContainText('12345 XP');

      const measure = await page.locator('header').evaluate((header) => {
        const visible = Array.from(header.querySelectorAll<HTMLElement>('*')).filter(
          (element) => element.offsetParent !== null,
        );
        return {
          height: header.getBoundingClientRect().height,
          rightmost: Math.max(...visible.map((element) => element.getBoundingClientRect().right)),
          overflow: header.scrollWidth - header.clientWidth,
          innerWidth: window.innerWidth,
        };
      });
      expect(measure.height).toBeLessThan(SINGLE_ROW_MAX_HEIGHT);
      expect(measure.overflow).toBeLessThanOrEqual(0);
      expect(measure.rightmost).toBeLessThanOrEqual(measure.innerWidth);
    });
  }
}
