import type {
  CameraConfig,
  CameraKeyframe,
  CameraMovement,
  CameraShotType,
  FilmShot,
  Vec3,
} from '@cartoon/shared-types';

export interface ShotFraming {
  position: Vec3;
  lookAt: Vec3;
  fov: number;
}

const SHOT_PRESETS: Record<CameraShotType, { radius: number; height: number; fov: number }> = {
  extremeWide: { radius: 22, height: 10, fov: 55 },
  wide: { radius: 16, height: 7, fov: 50 },
  establishing: { radius: 18, height: 8, fov: 52 },
  full: { radius: 12, height: 5, fov: 48 },
  medium: { radius: 8, height: 3.5, fov: 45 },
  mediumClose: { radius: 5.5, height: 2.6, fov: 40 },
  close: { radius: 4, height: 2.2, fov: 35 },
  extremeClose: { radius: 2.4, height: 1.8, fov: 28 },
  overShoulder: { radius: 5, height: 2.4, fov: 38 },
  twoShot: { radius: 9, height: 3.2, fov: 42 },
  pov: { radius: 1.5, height: 1.6, fov: 60 },
  highAngle: { radius: 10, height: 12, fov: 48 },
  lowAngle: { radius: 8, height: 1.2, fov: 42 },
  birdsEye: { radius: 2, height: 18, fov: 50 },
};

function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function scale(v: Vec3, s: number): Vec3 {
  return { x: v.x * s, y: v.y * s, z: v.z * s };
}

function framingForShot(shotType: CameraShotType, lookAt: Vec3, angle = 0.35): ShotFraming {
  const preset = SHOT_PRESETS[shotType];
  return {
    position: {
      x: lookAt.x + Math.cos(angle) * preset.radius,
      y: lookAt.y + preset.height,
      z: lookAt.z + Math.sin(angle) * preset.radius + preset.radius * 0.35,
    },
    lookAt,
    fov: preset.fov,
  };
}

function movementOffset(movement: CameraMovement, base: ShotFraming, progress: 0 | 1): ShotFraming {
  const dir = progress === 0 ? -1 : 1;
  switch (movement) {
    case 'static':
      return base;
    case 'pan':
      return {
        ...base,
        position: add(base.position, { x: dir * 2.5, y: 0, z: 0 }),
        lookAt: add(base.lookAt, { x: dir * 1.2, y: 0, z: 0 }),
      };
    case 'tilt':
      return {
        ...base,
        lookAt: add(base.lookAt, { x: 0, y: dir * 0.8, z: 0 }),
      };
    case 'dollyIn':
      return {
        ...base,
        position: add(
          base.position,
          scale(add(base.lookAt, scale(base.position, -1)), progress === 0 ? 0.25 : -0.15),
        ),
      };
    case 'dollyOut':
      return {
        ...base,
        position: add(
          base.position,
          scale(add(base.position, scale(base.lookAt, -1)), progress === 0 ? -0.1 : 0.2),
        ),
      };
    case 'zoomIn':
      return { ...base, fov: base.fov * (progress === 0 ? 1.15 : 0.85) };
    case 'zoomOut':
      return { ...base, fov: base.fov * (progress === 0 ? 0.9 : 1.2) };
    case 'tracking':
      return {
        ...base,
        position: add(base.position, { x: dir * 3, y: 0, z: dir * 1.5 }),
        lookAt: add(base.lookAt, { x: dir * 2, y: 0, z: 0 }),
      };
    case 'orbit': {
      const angle = progress === 0 ? 0.2 : 1.1;
      const radius =
        Math.hypot(base.position.x - base.lookAt.x, base.position.z - base.lookAt.z) || 8;
      return {
        position: {
          x: base.lookAt.x + Math.cos(angle) * radius,
          y: base.position.y,
          z: base.lookAt.z + Math.sin(angle) * radius,
        },
        lookAt: base.lookAt,
        fov: base.fov,
      };
    }
    case 'craneUp':
      return {
        ...base,
        position: add(base.position, { x: 0, y: progress === 0 ? -1.5 : 3, z: 0 }),
      };
    case 'craneDown':
      return {
        ...base,
        position: add(base.position, { x: 0, y: progress === 0 ? 2.5 : -1, z: 0 }),
      };
    case 'follow':
      return {
        ...base,
        position: add(base.position, { x: dir * 1.5, y: 0, z: dir * 2 }),
        lookAt: add(base.lookAt, { x: dir * 1.5, y: 0, z: dir * 1 }),
      };
    case 'focusTransition':
      return {
        ...base,
        lookAt: add(base.lookAt, { x: 0, y: progress === 0 ? 0.3 : -0.1, z: dir * 0.5 }),
        fov: base.fov * (progress === 0 ? 1.05 : 0.95),
      };
    default:
      return base;
  }
}

export function resolveShotLookAt(shot: FilmShot, characterPositions: Record<string, Vec3>): Vec3 {
  if (shot.lookAt) return shot.lookAt;
  if (shot.characterFocusId && characterPositions[shot.characterFocusId]) {
    const p = characterPositions[shot.characterFocusId]!;
    return { x: p.x, y: p.y + 1.2, z: p.z };
  }
  if (shot.environmentFocus) return { x: 0, y: 2, z: -4 };
  return { x: 0, y: 1.2, z: 0 };
}

export function filmShotToKeyframes(
  shot: FilmShot,
  characterPositions: Record<string, Vec3> = {},
): CameraKeyframe[] {
  const lookAt = resolveShotLookAt(shot, characterPositions);
  const base = framingForShot(shot.shotType, lookAt);
  const start =
    shot.startPosition && shot.lookAt
      ? {
          position: shot.startPosition,
          lookAt: shot.lookAt,
          fov: shot.fov ?? base.fov,
        }
      : movementOffset(shot.movement, base, 0);
  const end = shot.endPosition
    ? {
        position: shot.endPosition,
        lookAt: shot.lookAt ?? lookAt,
        fov: shot.endFov ?? shot.fov ?? base.fov,
      }
    : movementOffset(shot.movement, base, 1);

  if (shot.movement === 'static' && !shot.startPosition && !shot.endPosition) {
    return [
      {
        time: shot.start,
        position: start.position,
        lookAt: start.lookAt,
        fov: start.fov,
      },
    ];
  }

  return [
    {
      time: shot.start,
      position: start.position,
      lookAt: start.lookAt,
      fov: start.fov,
    },
    {
      time: shot.start + shot.duration,
      position: end.position,
      lookAt: end.lookAt,
      fov: end.fov,
    },
  ];
}

/** Expand ordered shots into a camera config with continuous keyframes (no jumps). */
export function shotsToCameraConfig(
  shots: FilmShot[],
  characterPositions: Record<string, Vec3> = {},
): CameraConfig {
  const sorted = [...shots].sort((a, b) => a.start - b.start);
  const keyframes: CameraKeyframe[] = [];

  for (let i = 0; i < sorted.length; i += 1) {
    const shot = sorted[i]!;
    const kfs = filmShotToKeyframes(shot, characterPositions);
    if (i > 0 && keyframes.length && kfs.length) {
      // Blend: keep previous end, start next shot from nearby framing to avoid jumps
      const prev = keyframes[keyframes.length - 1]!;
      const nextStart = kfs[0]!;
      if (Math.abs(prev.time - nextStart.time) < 0.05) {
        kfs[0] = {
          ...nextStart,
          position: {
            x: (prev.position.x + nextStart.position.x) / 2,
            y: (prev.position.y + nextStart.position.y) / 2,
            z: (prev.position.z + nextStart.position.z) / 2,
          },
          lookAt: {
            x: (prev.lookAt.x + nextStart.lookAt.x) / 2,
            y: (prev.lookAt.y + nextStart.lookAt.y) / 2,
            z: (prev.lookAt.z + nextStart.lookAt.z) / 2,
          },
        };
      }
    }
    keyframes.push(...kfs);
  }

  const first = keyframes[0];
  return {
    type: 'perspective',
    position: first?.position ?? { x: 8, y: 6, z: 12 },
    lookAt: first?.lookAt ?? { x: 0, y: 1, z: 0 },
    fov: first?.fov ?? 45,
    near: 0.1,
    far: 500,
    keyframes,
  };
}

export function legacyShotToFilmType(
  shot: 'wide' | 'medium' | 'close' | 'tracking' | 'orbit' | 'dolly' | 'pov',
): { shotType: CameraShotType; movement: CameraMovement } {
  switch (shot) {
    case 'wide':
      return { shotType: 'wide', movement: 'static' };
    case 'medium':
      return { shotType: 'medium', movement: 'static' };
    case 'close':
      return { shotType: 'close', movement: 'static' };
    case 'tracking':
      return { shotType: 'full', movement: 'tracking' };
    case 'orbit':
      return { shotType: 'medium', movement: 'orbit' };
    case 'dolly':
      return { shotType: 'medium', movement: 'dollyIn' };
    case 'pov':
      return { shotType: 'pov', movement: 'static' };
    default:
      return { shotType: 'medium', movement: 'static' };
  }
}
