import { describe, expect, it } from 'vitest';
import {
  estimateRemainingSeconds,
  frameProgress,
  getProductionProfile,
  listProductionProfiles,
  validateProductionProfile,
} from '../../packages/rendering-engine/src/profiles.js';
import {
  classifyRenderError,
  isRetryable,
  RESUMABLE_STAGES,
} from '../../packages/rendering-engine/src/recovery.js';

describe('production render profiles', () => {
  it('lists preview/standard/high/ultra', () => {
    const ids = listProductionProfiles().map((p) => p.id);
    expect(ids).toEqual(['preview', 'standard', 'high', 'ultra']);
    expect(getProductionProfile('standard').width).toBe(1920);
    expect(getProductionProfile('high').height).toBe(1440);
    expect(getProductionProfile('ultra').hardwareDependent).toBe(true);
  });

  it('validates against host limits and refuses 4K when unsupported', () => {
    expect(validateProductionProfile('preview', { maxWidth: 1920, maxHeight: 1080 }).ok).toBe(true);
    expect(validateProductionProfile('high', { maxWidth: 2560, maxHeight: 1440 }).ok).toBe(true);
    const ultra = validateProductionProfile('ultra', { maxWidth: 1920, maxHeight: 1080 });
    expect(ultra.ok).toBe(false);
    if (!ultra.ok) expect(ultra.error).toMatch(/4K|hardware|limits/i);
  });

  it('computes frame progress and ETA', () => {
    expect(frameProgress(12, 24)).toBe(0.5);
    expect(frameProgress(0, 0)).toBe(0);
    const eta = estimateRemainingSeconds({
      startedAt: new Date(Date.now() - 2000).toISOString(),
      currentFrame: 10,
      totalFrames: 20,
    });
    expect(eta).toBeGreaterThanOrEqual(0);
  });
});

describe('render recovery helpers', () => {
  it('classifies errors and retry policy', () => {
    expect(classifyRenderError('ffmpeg failed')).toBe('ffmpeg');
    expect(classifyRenderError('Chromium pageerror')).toBe('browser');
    expect(classifyRenderError('invalid schema')).toBe('validation');
    expect(isRetryable('transient', 0, 2)).toBe(true);
    expect(isRetryable('validation', 0, 2)).toBe(false);
    expect(isRetryable('ffmpeg', 2, 2)).toBe(false);
    expect(RESUMABLE_STAGES.has('encoding')).toBe(true);
  });
});
