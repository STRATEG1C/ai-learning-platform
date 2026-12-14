import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';

const DIST_INDEX = pathToFileURL(path.resolve('dist', 'index.html')).href;

test('a normal start shows none of the fallback texts, even after 9 seconds', async ({ page }) => {
  test.slow();
  await page.goto('/en');
  await page.getByRole('heading', { level: 1 }).first().waitFor({ state: 'attached' });
  await page.waitForTimeout(9000);
  await expect(page.getByText('needs a web server')).toHaveCount(0);
  await expect(page.getByText("couldn't start")).toHaveCount(0);
  await expect(page.getByText('Still loading')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'World map' })).toBeVisible();
});

test('opening dist/index.html directly explains that a web server is needed', async ({ page }) => {
  await page.goto(DIST_INDEX);
  await expect(page.getByText('Engineer Journey needs a web server.')).toBeVisible();
  await expect(page.getByText('npm run preview').first()).toBeVisible();
  await expect(page.getByText('Engineer Journey потрібен вебсервер')).toBeHidden();
});

test('a bundle that fails to load shows the "couldn\'t start" message', async ({ page }) => {
  await page.route('**/assets/index-*.js', (route) => route.fulfill({ status: 404, body: '' }));
  await page.goto('/en');
  await expect(page.getByText("Engineer Journey couldn't start.")).toBeVisible();
  await expect(page.locator('#pj-boot-error')).toContainText('Could not load');
  await expect(page.getByText('npm run dev').first()).toBeVisible();
});

test.describe('Ukrainian browser', () => {
  test.use({ locale: 'uk-UA' });

  test('the file:// message also shows the Ukrainian line', async ({ page }) => {
    await page.goto(DIST_INDEX);
    await expect(page.getByText('Engineer Journey needs a web server.')).toBeVisible();
    await expect(page.getByText('Engineer Journey потрібен вебсервер')).toBeVisible();
  });
});
