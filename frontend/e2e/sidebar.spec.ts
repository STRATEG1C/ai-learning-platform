import { expect, test } from '@playwright/test';

// The header scrolls away, so at the top of the page the sticky sidebar starts below it. Its end
// must still be on screen there, and after the page scrolls.
for (const scrollPage of [false, true]) {
  test(`the last sidebar item can be scrolled into view, ${scrollPage ? 'after the page scrolls' : 'at the top of the page'}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto('/en/python-basics');
    await page.getByRole('heading', { level: 1 }).first().waitFor({ state: 'attached' });
    const nav = page.getByRole('complementary', { name: 'Courses' }).getByRole('navigation');
    const last = nav.getByRole('listitem').last();
    await last.waitFor();
    if (scrollPage) await page.mouse.wheel(0, 600);
    await page.evaluate(() => {
      const panel = document.querySelector('aside [data-sidebar-scroll]');
      panel?.scrollTo({ top: panel.scrollHeight });
    });
    await page.waitForTimeout(100);
    const box = await last.boundingBox();
    expect(box).not.toBeNull();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(700);
  });
}
