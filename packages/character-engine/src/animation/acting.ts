import type { ActingCue, Expression } from '@cartoon/shared-types';
import type { CharacterRig } from '../rig.js';

export interface ActingSample {
  expression?: Expression;
  headNod: number;
  armLift: number;
  activeCueId?: string;
}

/** Deterministic procedural acting from timed cues (no randomness). */
export function sampleActingCues(cues: ActingCue[], time: number): ActingSample {
  let expression: Expression | undefined;
  let headNod = 0;
  let armLift = 0;
  let activeCueId: string | undefined;

  for (const cue of cues) {
    const end = cue.time + cue.duration;
    if (time < cue.time || time > end) continue;
    const u = (time - cue.time) / cue.duration;
    const envelope = Math.sin(Math.min(1, Math.max(0, u)) * Math.PI) * cue.intensity;
    activeCueId = cue.id;
    if (cue.expression) expression = cue.expression;
    if (cue.kind === 'emphasis' || cue.kind === 'reaction') headNod = Math.max(headNod, envelope);
    if (cue.kind === 'gesture' || cue.kind === 'glance') armLift = Math.max(armLift, envelope);
    if (cue.kind === 'hold' && cue.expression) expression = cue.expression;
  }

  return { expression, headNod, armLift, activeCueId };
}

export function applyActingSample(rig: CharacterRig, sample: ActingSample): void {
  if (sample.expression) rig.setExpression(sample.expression);
  if (sample.headNod > 0) {
    rig.head.rotation.x = -sample.headNod * 0.25;
  }
  if (sample.armLift > 0) {
    rig.rightArm.rotation.z = -sample.armLift * 0.9;
    rig.leftArm.rotation.z = sample.armLift * 0.35;
  }
}
