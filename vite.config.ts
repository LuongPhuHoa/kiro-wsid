import { defineConfig } from 'vite';

// Static output only: no server code, no outside services.
export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 0,
  },
});
