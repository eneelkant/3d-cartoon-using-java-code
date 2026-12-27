import { defineConfig } from 'vite';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@cartoon/audio-engine/browser': path.resolve(
        __dirname,
        '../../packages/audio-engine/src/browser.ts',
      ),
      '@cartoon/audio-engine': path.resolve(__dirname, '../../packages/audio-engine/src/index.ts'),
      '@cartoon/shared-types': path.resolve(__dirname, '../../packages/shared-types/src/index.ts'),
      '@cartoon/character-engine': path.resolve(
        __dirname,
        '../../packages/character-engine/src/index.ts',
      ),
      '@cartoon/animation-engine': path.resolve(
        __dirname,
        '../../packages/animation-engine/src/index.ts',
      ),
      '@cartoon/scene-engine': path.resolve(__dirname, '../../packages/scene-engine/src/index.ts'),
      '@cartoon/timeline-engine': path.resolve(
        __dirname,
        '../../packages/timeline-engine/src/index.ts',
      ),
    },
  },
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
