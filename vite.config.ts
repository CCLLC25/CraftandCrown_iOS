import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true
      },
      includeAssets: ['favicon.ico', 'apple-touch-icon.png'],
      manifest: {
        name: 'Craft & Crown Portal',
        short_name: 'Craft & Crown Portal',
        description: 'Premium general contracting client portal for Craft & Crown, Charlotte NC.',
        theme_color: '#f5a11b',
        background_color: '#09090b',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        version: '2.0.0', // Increment to force manifest update
        icons: [
          {
            src: 'https://i.imgur.com/drQkjm3.png?v=2.0',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'https://i.imgur.com/drQkjm3.png?v=2.0',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'https://i.imgur.com/drQkjm3.png?v=2.0',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
