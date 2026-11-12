import { defineConfig } from '@playwright/test';

const PORT = 4180;

/**
 * End-to-end tests run against the production build, in the installed Google Chrome
 * (no browser download: `channel: 'chrome'`). The default desktop context is not a mobile
 * emulation on purpose: the tests set the viewport themselves.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [{ name: 'chrome', use: { channel: 'chrome' } }],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
