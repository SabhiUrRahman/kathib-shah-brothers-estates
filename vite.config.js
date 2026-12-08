import { defineConfig } from 'vite';

// Relative base so the build works on GitHub Pages (/repo-name/) and any other host.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
  },
});
