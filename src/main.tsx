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
  registerSW({
    // Senza onNeedReload la libreria ricarica la pagina da sola quando arriva una versione nuova,
    // riportando in cima chi sta leggendo. Qui non deve succedere mai.
    onNeedReload: () => {},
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
