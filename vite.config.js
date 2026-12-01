import { defineConfig } from 'vite';

// base './' makes every URL in the build relative, so the same dist/ works
// on GitHub Pages (username.github.io/repo/), a custom domain, or locally.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', assetsInlineLimit: 0 },
  server: { port: 5180 }
});
