import { defineConfig } from 'vite';

const fromRoot = (relativePath: string): string =>
  decodeURIComponent(new URL(relativePath, import.meta.url).pathname);

export default defineConfig({
  publicDir: false,
  build: {
    outDir: fromRoot('./dist'),
    emptyOutDir: false,
    minify: false,
    lib: {
      entry: fromRoot('./src/content/content.ts'),
      name: 'GitHubWarmThemeContent',
      formats: ['iife'],
      fileName: () => 'content/content.js',
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
