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

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element #root not found');

createRoot(rootElement).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={createAppRouter()} />
    </AppProviders>
  </StrictMode>,
);
