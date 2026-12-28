import { describe, expect, it } from 'vitest';
import {
  CHARACTER_PRESETS,
  createCharacter,
  createDefinitionFromPreset,
  definitionToInstance,
  listAnimationClips,
} from '@cartoon/character-engine';
import { createId, nowIso } from '@cartoon/project-core';

const SPECIES = [
  'preset_cat',
  'preset_dog',
  'preset_elephant',
  'preset_monkey',
  'preset_bear',
  'preset_giraffe',
  'preset_gorilla',
  'preset_lion',
  'preset_rabbit',
  'preset_boy',
  'preset_fantasy',
] as const;

function makeRig(presetId: string) {
  const def = createDefinitionFromPreset(presetId, {
    id: createId('char'),
    createdAt: nowIso(),
    updatedAt: nowIso(),
  });
  const instance = definitionToInstance(def, {
    id: def.id,
    action: 'idle',
    expression: 'happy',
    position: { x: 0, y: 0, z: 0 },
  });
  return { def, rig: createCharacter(instance) };
}

describe('P009 species-specific builders', () => {
  it('creates a rig for every showcase species with limb groups', () => {
    for (const presetId of SPECIES) {
      const { rig } = makeRig(presetId);
      expect(rig.root).toBeTruthy();
      expect(rig.leftArm.children.length + rig.rightArm.children.length).toBeGreaterThan(0);
      expect(rig.leftLeg.children.length + rig.rightLeg.children.length).toBeGreaterThan(0);
      expect(rig.leftEye.geometry).toBeTruthy();
      expect(rig.mouth.geometry).toBeTruthy();
      rig.dispose();
    }
  });

  it('keeps stable preset ids and kinds', () => {
    for (const presetId of SPECIES) {
      const preset = CHARACTER_PRESETS.find((p) => p.id === presetId);
      expect(preset).toBeTruthy();
      const { def } = makeRig(presetId);
      expect(def.kind).toBe(preset!.kind);
      expect(def.id).toMatch(/^char_/);
    }
  });

  it('applies visibly different expression scales', () => {
    const { rig } = makeRig('preset_cat');
    rig.setExpression('neutral');
    const neutralY = rig.mouth.scale.y;
    rig.setExpression('laughing');
    expect(rig.mouth.scale.y).toBeGreaterThan(neutralY);
    rig.setExpression('sleepy');
    expect(rig.leftEye.scale.y).toBeLessThan(1);
    rig.dispose();
  });

  it('lists animation clips for each kind', () => {
    for (const presetId of SPECIES) {
      const preset = CHARACTER_PRESETS.find((p) => p.id === presetId)!;
      const clips = listAnimationClips(preset.kind);
      expect(clips.some((c) => c.action === 'idle')).toBe(true);
      expect(clips.some((c) => c.action === 'walk')).toBe(true);
    }
  });

  it('updates walk without throwing when limbs are grouped', () => {
    const { rig } = makeRig('preset_dog');
    rig.setAction('walk', 0, 2);
    expect(() => {
      for (let t = 0; t < 1; t += 0.1) rig.update(t);
    }).not.toThrow();
    expect(Math.abs(rig.leftLeg.rotation.x) + Math.abs(rig.rightLeg.rotation.x)).toBeGreaterThan(0);
    rig.dispose();
  });

  it('builds a serializable scene graph suitable for GLB export', () => {
    const { rig } = makeRig('preset_elephant');
    let meshes = 0;
    rig.root.traverse((obj) => {
      const mesh = obj as { isMesh?: boolean };
      if (mesh.isMesh) meshes += 1;
    });
    expect(meshes).toBeGreaterThan(8);
    expect(rig.root.visible).toBe(true);
    // Full GLB binary round-trip needs a browser FileReader; covered in Character Studio + e2e.
    rig.dispose();
  });
});
