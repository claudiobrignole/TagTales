import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import App from './App.tsx';

// @ts-ignore
import { registerSW } from 'virtual:pwa-register';

import './index.css';
import './firebase';
import './i18n';

if ('serviceWorker' in navigator && typeof window !== 'undefined') {
  // Non forzare il reload automatico mentre l'utente sta scrivendo o scorrendo la pagina.
  registerSW({
    immediate: false,
    // Alcuni browser integrati nelle app non ammettono il service worker: il sito funziona lo stesso.
    onRegisterError: (error) => console.info('[PWA] Modalità offline non disponibile:', error?.message || error),
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <HelmetProvider>
        <App />
      </HelmetProvider>
    </ErrorBoundary>
  </StrictMode>,
);
