import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Law for Learn · ระบบเรียนรู้กฎหมายและฝึกวินิจฉัย ออฟไลน์',
        short_name: 'Law for Learn',
        description: 'ระบบติว Pre-Degree นิติศาสตร์ ม.รามคำแหง ผังมาตรากฎหมาย และคลังงานคดีจริง แบบ Zero-API',
        theme_color: '#FAF9F5',
        background_color: '#FAF9F5',
        display: 'standalone',
        lang: 'th',
        icons: [
          {
            src: 'favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml'
          }
        ]
      },
      workbox: {
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          {
            urlPattern: /\/db\/.*\.json$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'static-law-db-v3',
              networkTimeoutSeconds: 3,
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 * 30
              }
            }
          }
        ]
      }
    })
  ]
});
