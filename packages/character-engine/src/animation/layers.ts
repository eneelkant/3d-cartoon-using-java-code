import type {
  Action,
  AnimationIntelligenceState,
  AnimationLayer,
  Expression,
} from '@cartoon/shared-types';

export interface LayerComposition {
  action?: Action;
  expression?: Expression;
  weight: number;
  activeLayerIds: string[];
}

function layerActive(layer: AnimationLayer, time: number): boolean {
  if (!layer.enabled) return false;
  if (time < layer.start) return false;
  if (layer.duration !== undefined && time > layer.start + layer.duration) return false;
  return true;
}

/** Compose enabled layers for a character at local/scene time. Later layers override earlier. */
export function composeLayers(
  state: AnimationIntelligenceState | undefined,
  characterId: string,
  time: number,
): LayerComposition {
  const layers = (state?.layers ?? []).filter(
    (l) => l.characterId === characterId && layerActive(l, time),
  );
  let action: Action | undefined;
  let expression: Expression | undefined;
  let weight = 1;
  const activeLayerIds: string[] = [];

  for (const layer of layers) {
    activeLayerIds.push(layer.id);
    weight = layer.weight;
    if (layer.action) action = layer.action;
    if (layer.expression) expression = layer.expression;
  }

  return { action, expression, weight, activeLayerIds };
}
