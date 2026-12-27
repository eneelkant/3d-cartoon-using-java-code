import type {
  AnimationLayer,
  ProjectDocument,
  Timeline,
} from '@cartoon/shared-types';
import { interpolateKeyframes } from './interpolate.js';

export interface CharacterTrackSample {
  trackId: string;
  property: string;
  value: number | { x: number; y: number; z: number } | string;
}

/** Evaluate character-kind timeline tracks at global time. */
export function evaluateCharacterTracks(
  timeline: Timeline | undefined,
  characterId: string,
  globalTime: number,
): CharacterTrackSample[] {
  if (!timeline?.tracks?.length) return [];
  const samples: CharacterTrackSample[] = [];
  for (const track of timeline.tracks) {
    if (track.kind !== 'character') continue;
    if (track.targetId !== characterId) continue;
    if (track.muted) continue;
    for (const prop of ['position', 'rotation', 'scale', 'opacity', 'custom'] as const) {
      const keys = track.keyframes.filter((k) => k.property === prop);
      if (!keys.length) continue;
      const value = interpolateKeyframes(keys, globalTime);
      if (value !== undefined) {
        samples.push({ trackId: track.id, property: prop, value: value as CharacterTrackSample['value'] });
      }
    }
  }
  return samples;
}

/** Map track custom keyframes into ephemeral animation layers for intelligence preview. */
export function tracksToLayerHints(
  project: ProjectDocument,
  characterId: string,
  globalTime: number,
): AnimationLayer[] {
  const samples = evaluateCharacterTracks(project.timeline, characterId, globalTime);
  return samples
    .filter((s) => s.property === 'custom' && typeof s.value === 'string')
    .map((s, i) => ({
      id: `track_hint_${s.trackId}_${i}`,
      name: `Track ${s.trackId}`,
      kind: 'track' as const,
      characterId,
      enabled: true,
      weight: 1,
      start: 0,
      metadata: { trackId: s.trackId, value: s.value },
    }));
}
