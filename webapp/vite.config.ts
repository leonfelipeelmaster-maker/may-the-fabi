import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './', // relative paths, so it works from any sub-folder or host
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      workbox: { globPatterns: ['**/*.{js,css,html,webp,png,svg,mp3,woff2}'] },
      manifest: {
        name: 'May the Fabi be with you',
        short_name: 'May the Fabi',
        description: 'Tu mascota, minijuegos y una aventura navideña.',
        lang: 'es-MX',
        start_url: './',
        display: 'standalone',
        background_color: '#1c2a5a',
        theme_color: '#1c2a5a',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
});
