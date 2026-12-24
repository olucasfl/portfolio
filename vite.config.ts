import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// A imagem de compartilhamento precisa de endereço completo. Na Vercel ele vem do próprio build.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const site = host ? `https://${host}` : '';

export default defineConfig({
  plugins: [
    react(),
    { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', site) },
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Lucas Farias · Desenvolvedor Full Stack',
        short_name: 'Lucas Farias',
        description: 'Portfólio de Lucas Farias: projetos, trajetória e tecnologias.',
        lang: 'pt-BR',
        start_url: '/',
        display: 'standalone',
        background_color: '#08080a',
        theme_color: '#08080a',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,webp,ico}', '**/*latin-wght-normal*.woff2', 'apple-touch-icon.png'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
    }),
  ],
});
