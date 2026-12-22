import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths, so the build works from any folder.
  base: './',
  // Not Vite's default port, so Sortie's dev server can run at the same time.
  server: { open: false, port: 5174, strictPort: true },
  build: { target: 'es2022' },
});
