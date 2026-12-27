import { describe, expect, it } from 'vitest';
import { EasingSchema, Vec3Schema } from './vec.js';

describe('Vec3Schema', () => {
  it('accepts valid vectors', () => {
    expect(Vec3Schema.parse({ x: 1, y: 2, z: 3 })).toEqual({ x: 1, y: 2, z: 3 });
  });

  it('rejects incomplete vectors', () => {
    expect(() => Vec3Schema.parse({ x: 1, y: 2 })).toThrow();
  });
});

describe('EasingSchema', () => {
  it('accepts known easing names', () => {
    expect(EasingSchema.parse('easeInOutCubic')).toBe('easeInOutCubic');
  });
});
