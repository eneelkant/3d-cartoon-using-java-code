import { defineConfig } from 'vite';
import path from 'node:path';

export default defineConfig({
  build: {
    lib: {
      entry: path.resolve(__dirname, 'src/render-app.ts'),
      name: 'CartoonRenderApp',
      formats: ['es'],
      fileName: () => 'render-app.js',
    },
    outDir: 'dist/render-page',
    emptyOutDir: false,
    sourcemap: true,
    target: 'es2022',
  },
});
