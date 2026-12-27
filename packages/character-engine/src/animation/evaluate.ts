import type {
  AnimationIntelligenceState,
  CharacterInstance,
  Expression,
  VisemeId,
} from '@cartoon/shared-types';
import type { CharacterRig } from '../rig.js';
import { applyActingSample, sampleActingCues } from './acting.js';
import { applyIkTarget } from './ik.js';
import { composeLayers } from './layers.js';
import { retargetAction } from './retarget.js';

export interface EvaluateOptions {
  intelligence?: AnimationIntelligenceState;
  /** Dialogue / lipsync overrides acting & base expression when set. */
  dialogueExpression?: Expression;
  dialogueViseme?: VisemeId;
  /** Source kind for retarget when clip authored for another species. */
  retargetSourceKind?: CharacterInstance['kind'];
  retargetMapId?: string;
}

export interface EvaluateSummary {
  action: CharacterInstance['action'];
  expression: Expression;
  activeLayerIds: string[];
  ikApplied: string[];
  actingCueId?: string;
  retargeted: boolean;
}

/**
 * Single evaluation entry for studio + renderer.
 * Precedence: dialogue viseme/expression > acting > layers > instance action.
 */
export function evaluateCharacterAnimation(
  rig: CharacterRig,
  instance: CharacterInstance,
  time: number,
  options: EvaluateOptions = {},
): EvaluateSummary {
  const intel = options.intelligence;
  const composed = composeLayers(intel, instance.id, time);

  let action = composed.action ?? instance.action;
  let retargeted = false;
  if (options.retargetSourceKind && options.retargetSourceKind !== instance.kind) {
    const map = intel?.retargetMaps.find((m) => m.id === options.retargetMapId)
      ?? intel?.retargetMaps.find(
        (m) => m.sourceKind === options.retargetSourceKind && m.targetKind === instance.kind,
      );
    action = retargetAction(action, options.retargetSourceKind, instance.kind, map);
    retargeted = true;
  }

  const localTime = Math.max(0, time - (instance.actionStart ?? 0));
  rig.setPose(instance.position, instance.rotation);
  rig.setAction(action, 0, instance.actionDuration || 2);
  rig.update(localTime);

  let expression: Expression = composed.expression ?? instance.expression ?? 'neutral';
  const cues = (intel?.actingCues ?? []).filter((c) => c.characterId === instance.id);
  const acting = sampleActingCues(cues, time);
  if (acting.expression) expression = acting.expression;
  applyActingSample(rig, acting);
  rig.setExpression(expression);

  if (options.dialogueExpression) {
    expression = options.dialogueExpression;
    rig.setExpression(expression);
  }
  if (options.dialogueViseme) {
    rig.setViseme(options.dialogueViseme);
  } else {
    rig.clearViseme();
  }

  const ikApplied: string[] = [];
  for (const target of intel?.ikTargets ?? []) {
    if (target.characterId !== instance.id || !target.enabled) continue;
    if (time < target.start) continue;
    if (target.duration !== undefined && time > target.start + target.duration) continue;
    const result = applyIkTarget(rig, target.chain, target.target, target.blend);
    if (result.applied) ikApplied.push(target.id);
  }

  return {
    action,
    expression,
    activeLayerIds: composed.activeLayerIds,
    ikApplied,
    actingCueId: acting.activeCueId,
    retargeted,
  };
}

/** Pure preview helper for MCP (no Three.js side effects beyond optional rig). */
export function previewAnimationState(
  instance: CharacterInstance,
  time: number,
  intelligence?: AnimationIntelligenceState,
): EvaluateSummary {
  const composed = composeLayers(intelligence, instance.id, time);
  const cues = (intelligence?.actingCues ?? []).filter((c) => c.characterId === instance.id);
  const acting = sampleActingCues(cues, time);
  return {
    action: composed.action ?? instance.action,
    expression: acting.expression ?? composed.expression ?? instance.expression ?? 'neutral',
    activeLayerIds: composed.activeLayerIds,
    ikApplied: (intelligence?.ikTargets ?? [])
      .filter((t) => t.characterId === instance.id && t.enabled && time >= t.start)
      .map((t) => t.id),
    actingCueId: acting.activeCueId,
    retargeted: false,
  };
}
