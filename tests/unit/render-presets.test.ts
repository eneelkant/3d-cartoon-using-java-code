import { describe, expect, it } from 'vitest';
import { assertSafePath, resolveDimensions } from '@cartoon/rendering-engine';
import path from 'node:path';

describe('rendering helpers', () => {
  it('resolves preview dimensions to even values', () => {
    const dims = resolveDimensions({
      preset: 'preview',
      aspectRatio: '16:9',
      fps: 24,
      format: 'mp4',
      outputDir: 'out',
      includeAudio: true,
      timeoutMs: 1000,
    });
    expect(dims.width % 2).toBe(0);
    expect(dims.height % 2).toBe(0);
  });

  it('blocks path traversal', () => {
    const root = path.resolve('/tmp/cartoon-root');
    expect(() => assertSafePath(root, '../etc/passwd')).toThrow();
  });
});
