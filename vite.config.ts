import { defineConfig } from 'vite';

const fromRoot = (relativePath: string): string =>
  decodeURIComponent(new URL(relativePath, import.meta.url).pathname);

export default defineConfig({
  root: fromRoot('./src'),
  publicDir: fromRoot('./public'),
  build: {
    outDir: fromRoot('./dist'),
    emptyOutDir: true,
    cssCodeSplit: true,
    minify: false,
    rollupOptions: {
      input: {
        popup: fromRoot('./src/popup/popup.html'),
        'background/service-worker': fromRoot('./src/background/service-worker.ts'),
        'styles/theme': fromRoot('./src/styles/index.css'),
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'background/service-worker') {
            return 'background/service-worker.js';
          }
          if (chunkInfo.name === 'popup') {
            return 'popup/popup.js';
          }
          return 'assets/[name].js';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const names = assetInfo.names ?? [];
          const fileName = names[0] ?? assetInfo.name ?? '';
          if (fileName.endsWith('.css')) {
            if (fileName.includes('theme') || fileName.includes('index')) {
              return 'styles/theme.css';
            }
            if (fileName.includes('popup')) {
              return 'popup/popup.css';
            }
          }
          return 'assets/[name][extname]';
        },
      },
    },
  },
});
