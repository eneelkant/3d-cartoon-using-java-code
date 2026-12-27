import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  base: process.env.BASE_URL || '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@cartoon/shared-types': path.resolve(__dirname, '../../packages/shared-types/src/index.ts'),
      '@cartoon/project-core': path.resolve(__dirname, '../../packages/project-core/src/index.ts'),
      '@cartoon/timeline-engine': path.resolve(
        __dirname,
        '../../packages/timeline-engine/src/index.ts',
      ),
      '@cartoon/storyboard-engine': path.resolve(
        __dirname,
        '../../packages/storyboard-engine/src/index.ts',
      ),
      '@cartoon/agent-orchestrator': path.resolve(
        __dirname,
        '../../packages/agent-orchestrator/src/index.ts',
      ),
      '@cartoon/animation-engine': path.resolve(
        __dirname,
        '../../packages/animation-engine/src/index.ts',
      ),
      '@cartoon/character-engine': path.resolve(
        __dirname,
        '../../packages/character-engine/src/index.ts',
      ),
      '@cartoon/scene-engine': path.resolve(__dirname, '../../packages/scene-engine/src/index.ts'),
      '@cartoon/audio-engine/browser': path.resolve(
        __dirname,
        '../../packages/audio-engine/src/browser.ts',
      ),
      '@cartoon/audio-engine': path.resolve(__dirname, '../../packages/audio-engine/src/index.ts'),
      '@cartoon/rendering-engine': path.resolve(
        __dirname,
        '../../packages/rendering-engine/src/index.ts',
      ),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
