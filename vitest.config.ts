import path from 'node:path';
import { defineConfig } from 'vitest/config';

const pkg = (name: string) => path.resolve(__dirname, `packages/${name}/src/index.ts`);

export default defineConfig({
  resolve: {
    alias: {
      '@cartoon/shared-types': pkg('shared-types'),
      '@cartoon/project-core': pkg('project-core'),
      '@cartoon/platform': pkg('platform'),
      '@cartoon/timeline-engine': pkg('timeline-engine'),
      '@cartoon/storyboard-engine': pkg('storyboard-engine'),
      '@cartoon/agent-orchestrator': pkg('agent-orchestrator'),
      '@cartoon/rendering-engine': pkg('rendering-engine'),
      '@cartoon/audio-engine/node': path.resolve(__dirname, 'packages/audio-engine/src/node.ts'),
      '@cartoon/audio-engine/browser': path.resolve(
        __dirname,
        'packages/audio-engine/src/browser.ts',
      ),
      '@cartoon/audio-engine': pkg('audio-engine'),
      '@cartoon/animation-engine': pkg('animation-engine'),
      '@cartoon/character-engine': pkg('character-engine'),
      '@cartoon/scene-engine': pkg('scene-engine'),
    },
  },
  test: {
    include: [
      'tests/unit/**/*.{test,spec}.ts',
      'tests/integration/**/*.{test,spec}.ts',
      'packages/**/src/**/*.{test,spec}.ts',
    ],
    exclude: ['**/node_modules/**', '**/dist/**', 'tests/e2e/**'],
    environment: 'node',
    globals: false,
  },
});
