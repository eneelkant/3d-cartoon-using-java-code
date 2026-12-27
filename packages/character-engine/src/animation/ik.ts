import type { IkChainId, Vec3 } from '@cartoon/shared-types';
import type { CharacterRig } from '../rig.js';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Simple procedural IK: aim a limb group toward a world-space target by
 * rotating the limb around X/Z. Not a full CCD/FABRIK solver — cartoon-safe.
 */
export function applyIkTarget(
  rig: CharacterRig,
  chain: IkChainId,
  target: Vec3,
  blend = 1,
): { chain: IkChainId; applied: boolean; yaw: number; pitch: number } {
  const t = Math.min(1, Math.max(0, blend));
  if (t <= 0) return { chain, applied: false, yaw: 0, pitch: 0 };

  const limb =
    chain === 'leftArm'
      ? rig.leftArm
      : chain === 'rightArm'
        ? rig.rightArm
        : chain === 'leftLeg'
          ? rig.leftLeg
          : chain === 'rightLeg'
            ? rig.rightLeg
            : chain === 'head'
              ? rig.head
              : rig.tail;

  const root = rig.root.position;
  const dx = target.x - root.x;
  const dy = target.y - (root.y + 1);
  const dz = target.z - root.z;
  const yaw = Math.atan2(dx, Math.max(0.01, Math.abs(dz) + 0.01));
  const pitch = Math.atan2(dy, Math.hypot(dx, dz) + 0.01);

  limb.rotation.y = lerp(limb.rotation.y, yaw * 0.6, t);
  limb.rotation.x = lerp(limb.rotation.x, -pitch * 0.8, t);
  return { chain, applied: true, yaw, pitch };
}
