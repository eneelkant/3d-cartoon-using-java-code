import { describe, expect, it } from 'vitest';
import {
  buildDefaultRetargetMap,
  composeLayers,
  previewAnimationState,
  retargetAction,
  sampleActingCues,
} from '@cartoon/character-engine';
import type { AnimationIntelligenceState, CharacterInstance } from '@cartoon/shared-types';
import { evaluateCharacterTracks } from '@cartoon/timeline-engine';

const instance = {
  id: 'char_1',
  kind: 'monkey',
  name: 'Momo',
  appearance: {},
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0 },
  expression: 'neutral',
  action: 'idle',
  actionStart: 0,
  actionDuration: 2,
} as CharacterInstance;

describe('animation intelligence', () => {
  it('composes facial layers over base action', () => {
    const state: AnimationIntelligenceState = {
      layers: [
        {
          id: 'l1',
          name: 'Smile',
          kind: 'facial',
          characterId: 'char_1',
          enabled: true,
          weight: 1,
          start: 0,
          duration: 2,
          expression: 'happy',
          metadata: {},
        },
      ],
      ikTargets: [],
      retargetMaps: [],
      actingCues: [],
    };
    const composed = composeLayers(state, 'char_1', 0.5);
    expect(composed.expression).toBe('happy');
    expect(composed.activeLayerIds).toEqual(['l1']);
  });

  it('retargets locomotion across kinds', () => {
    expect(retargetAction('crossBridge', 'elephant', 'human')).toBe('walk');
    const map = buildDefaultRetargetMap('elephant', 'monkey');
    expect(map.sourceKind).toBe('elephant');
    expect(map.actionMap.crossBridge).toBe('walk');
  });

  it('samples acting cues deterministically', () => {
    const sample = sampleActingCues(
      [
        {
          id: 'c1',
          characterId: 'char_1',
          kind: 'gesture',
          time: 1,
          duration: 0.5,
          intensity: 1,
          expression: 'surprised',
          notes: '',
        },
      ],
      1.25,
    );
    expect(sample.expression).toBe('surprised');
    expect(sample.armLift).toBeGreaterThan(0);
    expect(sample.activeCueId).toBe('c1');
  });

  it('previews without WebGL', () => {
    const summary = previewAnimationState(instance, 0.2, {
      layers: [],
      ikTargets: [
        {
          id: 'ik1',
          characterId: 'char_1',
          chain: 'rightArm',
          target: { x: 1, y: 1, z: 0 },
          enabled: true,
          blend: 1,
          start: 0,
        },
      ],
      retargetMaps: [],
      actingCues: [],
    });
    expect(summary.action).toBe('idle');
    expect(summary.ikApplied).toContain('ik1');
  });

  it('evaluates character timeline tracks', () => {
    const samples = evaluateCharacterTracks(
      {
        fps: 24,
        duration: 4,
        tracks: [
          {
            id: 't1',
            name: 'Pos',
            kind: 'character',
            targetId: 'char_1',
            muted: false,
            locked: false,
            keyframes: [
              { time: 0, property: 'opacity', value: 0, easing: 'linear' },
              { time: 2, property: 'opacity', value: 1, easing: 'linear' },
            ],
          },
        ],
      },
      'char_1',
      1,
    );
    expect(samples).toHaveLength(1);
    expect(samples[0]?.property).toBe('opacity');
    expect(samples[0]?.value).toBe(0.5);
  });
});
