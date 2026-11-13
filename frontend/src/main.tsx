import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import '@fontsource-variable/inter';
import '@fontsource-variable/nunito';
import '@fontsource/jetbrains-mono/400.css';
import '@/styles/tokens.css';
import '@/styles/global.css';
import { AppProviders } from '@/app/AppProviders';
import { createAppRouter } from '@/app/router';
import { markMounted, showStartupError } from '@/lib/bootFallback';
import { clearReloadFlagSoon, reloadOnce } from '@/lib/staleChunk';

// Any synchronous startup failure is explained by the fallback in index.html, not a blank page.
try {
  // A code chunk that is gone (after a deploy) needs a fresh index.html: reload, but only once.
  window.addEventListener('vite:preloadError', (event) => {
    if (reloadOnce()) event.preventDefault();
  });
  clearReloadFlagSoon();

  const rootElement = document.getElementById('root');
  if (!rootElement) throw new Error('Root element #root not found');

  createRoot(rootElement).render(
    <StrictMode>
      <AppProviders>
        <RouterProvider router={createAppRouter()} />
      </AppProviders>
    </StrictMode>,
  );
  markMounted();
} catch (error) {
  showStartupError(error);
}
