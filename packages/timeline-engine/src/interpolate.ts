import type { Keyframe, Vec3 } from '@cartoon/shared-types';
import { applyEasing } from './easing.js';

function isVec3(value: unknown): value is Vec3 {
  return (
    typeof value === 'object' &&
    value !== null &&
    'x' in value &&
    'y' in value &&
    'z' in value &&
    typeof (value as Vec3).x === 'number'
  );
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
  };
}

export function interpolateKeyframes(
  keyframes: Keyframe[],
  time: number,
): number | Vec3 | string | undefined {
  if (keyframes.length === 0) return undefined;
  const sorted = [...keyframes].sort((a, b) => a.time - b.time);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (!first || !last) return undefined;
  if (time <= first.time) return first.value;
  if (time >= last.time) return last.value;

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (!a || !b) continue;
    if (time >= a.time && time <= b.time) {
      const span = b.time - a.time || 1;
      const t = applyEasing((time - a.time) / span, a.easing);
      if (typeof a.value === 'number' && typeof b.value === 'number') {
        return lerp(a.value, b.value, t);
      }
      if (isVec3(a.value) && isVec3(b.value)) {
        return lerpVec3(a.value, b.value, t);
      }
      return t < 0.5 ? a.value : b.value;
    }
  }
  return last.value;
}

export function frameToTime(frame: number, fps: number): number {
  return frame / Math.max(1, fps);
}

export function timeToFrame(time: number, fps: number): number {
  return Math.round(time * Math.max(1, fps));
}

export function totalFrames(duration: number, fps: number): number {
  return Math.max(1, Math.ceil(duration * Math.max(1, fps)));
}
