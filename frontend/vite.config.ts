import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';
import { frontmatterPlugin } from './vite/frontmatterPlugin.ts';

const contentDir = fileURLToPath(new URL('../content', import.meta.url));

export default defineConfig({
  plugins: [
    frontmatterPlugin(),
    react(),
    {
      // content/ is outside the Vite root, so Vite doesn't watch it and
      // import.meta.glob misses lesson folders added while the server runs.
      name: 'watch-content',
      configureServer(server) {
        server.watcher.add(contentDir);
      },
    },
  ],
  resolve: {
    alias: [
      { find: '@content', replacement: contentDir },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) },
    ],
  },
  server: {
    fs: {
      // Allow reading the repository root so M2 can load ../content.
      allow: ['..'],
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
    // Playwright runs e2e/ (npm run e2e), not Vitest.
    exclude: [...configDefaults.exclude, 'e2e/**'],
  },
});
