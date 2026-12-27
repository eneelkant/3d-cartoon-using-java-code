import type { Action, CharacterKind, RetargetMap } from '@cartoon/shared-types';

const DEFAULT_ACTION_MAP: Partial<Record<Action, Action>> = {
  crossBridge: 'walk',
  swim: 'walk',
  climb: 'jump',
};

/** Built-in kind affinity: biped ↔ quadruped soft fallbacks. */
const BIPEDS: CharacterKind[] = ['human', 'monkey', 'gorilla', 'robot', 'fantasy'];

export function isBiped(kind: CharacterKind): boolean {
  return BIPEDS.includes(kind);
}

export function retargetAction(
  action: Action,
  sourceKind: CharacterKind,
  targetKind: CharacterKind,
  map?: RetargetMap | null,
): Action {
  if (map?.actionMap[action]) {
    return map.actionMap[action] as Action;
  }
  if (sourceKind === targetKind) return action;
  if (map?.actionMap[action] === undefined && DEFAULT_ACTION_MAP[action]) {
    // Prefer explicit default remaps when crossing species
    if (isBiped(sourceKind) !== isBiped(targetKind)) {
      return DEFAULT_ACTION_MAP[action]!;
    }
  }
  return action;
}

export function buildDefaultRetargetMap(
  sourceKind: CharacterKind,
  targetKind: CharacterKind,
): RetargetMap {
  return {
    id: `retarget_${sourceKind}_to_${targetKind}`,
    name: `${sourceKind} → ${targetKind}`,
    sourceKind,
    targetKind,
    actionMap: Object.fromEntries(
      Object.entries(DEFAULT_ACTION_MAP).map(([k, v]) => [k, v as string]),
    ),
    scale: isBiped(sourceKind) === isBiped(targetKind) ? 1 : 0.9,
    notes: 'Procedural retarget — maps locomotion actions across character kinds',
  };
}
