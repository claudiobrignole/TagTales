import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', '');
  return {
    plugins: [
      react(), 
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
        manifest: {
          name: 'TagTales Gallery',
          short_name: 'TagTales',
          description: 'The story of every writer begins with a tag',
          theme_color: '#000000',
          background_color: '#000000',
          display: 'standalone',
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png'
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png'
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any maskable'
            }
          ]
        },
        workbox: {
          // MAI skipWaiting/clientsClaim: facevano ricaricare la pagina (e tornare in cima) a chi stava leggendo
          // subito dopo una pubblicazione. La versione nuova entra in uso quando il visitatore chiude il sito.
          skipWaiting: false,
          clientsClaim: false,
          // Le pagine arrivano sempre dal server, così sono aggiornate; la copia salvata serve solo senza rete.
          globPatterns: ['**/*.{js,css}'],
          navigateFallback: null,
          runtimeCaching: [
            {
              urlPattern: ({ request, url }) =>
                request.mode === 'navigate' && !url.pathname.startsWith('/api/') && !url.pathname.startsWith('/app'),
              handler: 'NetworkFirst',
              options: { cacheName: 'pagine', expiration: { maxEntries: 30 }, cacheableResponse: { statuses: [200] } },
            },
          ],
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 5000000,
          globIgnores: [
            '**/*.map',
            '**/Spray_Texture_*.png',
            '**/Spruzzo-*.png',
            '**/Spruzzo-*.jpeg',
            '**/apple-splash-*.png',
          ],
        }
      })
    ],
    define: {
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            if (id.includes('firebase')) return 'vendor-firebase';
            if (id.includes('motion') || id.includes('framer-motion')) return 'vendor-motion';
            if (id.includes('i18next')) return 'vendor-i18n';
            if (id.includes('react-router') || id.includes('/react-dom/') || id.includes('/react/')) return 'vendor-react';
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
