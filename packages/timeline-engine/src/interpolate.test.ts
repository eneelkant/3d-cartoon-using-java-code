import { describe, expect, it } from 'vitest';
import { applyEasing } from './easing.js';
import { frameToTime, interpolateKeyframes, timeToFrame } from './interpolate.js';

describe('applyEasing', () => {
  it('keeps endpoints for cubic easing', () => {
    expect(applyEasing(0, 'easeInOutCubic')).toBe(0);
    expect(applyEasing(1, 'easeInOutCubic')).toBe(1);
  });
});

describe('interpolateKeyframes', () => {
  it('lerps numeric keyframes', () => {
    const value = interpolateKeyframes(
      [
        { id: 'a', time: 0, property: 'opacity', value: 0, easing: 'linear' },
        { id: 'b', time: 2, property: 'opacity', value: 10, easing: 'linear' },
      ],
      1,
    );
    expect(value).toBe(5);
  });

  it('lerps vec3 keyframes', () => {
    const value = interpolateKeyframes(
      [
        {
          id: 'a',
          time: 0,
          property: 'position',
          value: { x: 0, y: 0, z: 0 },
          easing: 'linear',
        },
        {
          id: 'b',
          time: 1,
          property: 'position',
          value: { x: 10, y: 0, z: 0 },
          easing: 'linear',
        },
      ],
      0.5,
    );
    expect(value).toEqual({ x: 5, y: 0, z: 0 });
  });
});

describe('frame helpers', () => {
  it('converts frames and time', () => {
    expect(frameToTime(24, 24)).toBe(1);
    expect(timeToFrame(1, 24)).toBe(24);
  });
});
