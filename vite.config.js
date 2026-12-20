import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [VitePWA({
    registerType: 'prompt',
    manifest: false, // public/manifest.webmanifest is the source of truth
    workbox: { globPatterns: ['**/*.{js,css,html,webp,png,webmanifest}'], maximumFileSizeToCacheInBytes: 6 * 1024 * 1024, navigateFallback: 'index.html' },
  })],
  test: { environment: 'node', include: ['tests/unit/**/*.test.js'] },
});
