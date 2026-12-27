import { describe, expect, it } from 'vitest';
import {
  CharacterLibrary,
  createDefinitionFromPreset,
  deserializeCharacter,
  parseCharacterPrompt,
  serializeCharacter,
  definitionToInstance,
  listAnimationClips,
  clipSupportsKind,
} from '@cartoon/character-engine';
import { CharacterDefinitionSchema, resolveInstanceAppearance } from '@cartoon/shared-types';

describe('character library + identity', () => {
  it('creates from preset and serializes round-trip', () => {
    const lib = new CharacterLibrary();
    const created = lib.createFromPreset('preset_elephant', 'Ellie');
    expect(created.kind).toBe('elephant');
    expect(created.name).toBe('Ellie');
    const json = serializeCharacter(created);
    const restored = deserializeCharacter(json);
    expect(restored.id).toBe(created.id);
    expect(restored.appearance.primaryColor).toBe(created.appearance.primaryColor);
  });

  it('parses NL prompt deterministically', () => {
    const parsed = parseCharacterPrompt(
      'friendly baby elephant with large ears, grey skin, big brown eyes and a small round body',
    );
    expect(parsed.kind).toBe('elephant');
    expect(parsed.appearance.proportions?.earSize).toBeGreaterThan(1);
  });

  it('keeps stable library id across scene instances', () => {
    const def = createDefinitionFromPreset('preset_monkey', {
      id: 'charlib_stable',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    });
    const a = definitionToInstance(def, { id: 'scene_a_char', position: { x: 1, y: 0, z: 0 } });
    const b = definitionToInstance(def, { id: 'scene_b_char', position: { x: -1, y: 0, z: 0 } });
    expect(a.libraryCharacterId).toBe('charlib_stable');
    expect(b.libraryCharacterId).toBe('charlib_stable');
    expect(a.id).not.toBe(b.id);
  });

  it('resolves appearance overrides without mutating library', () => {
    const def = CharacterDefinitionSchema.parse({
      id: 'c1',
      name: 'Test',
      kind: 'bear',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      appearance: { primaryColor: '#6b4423', scale: 1 },
    });
    const appearance = resolveInstanceAppearance(
      {
        id: 'i1',
        kind: 'bear',
        name: 'Test',
        libraryCharacterId: 'c1',
        appearance: {},
        appearanceOverride: { primaryColor: '#ff0000' },
        expression: 'neutral',
        action: 'idle',
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        actionStart: 0,
        actionDuration: 2,
      },
      def,
    );
    expect(appearance.primaryColor).toBe('#ff0000');
    expect(def.appearance.primaryColor).toBe('#6b4423');
  });

  it('lists animation clips with kind filtering', () => {
    const all = listAnimationClips();
    expect(all.length).toBeGreaterThanOrEqual(12);
    expect(clipSupportsKind('wave', 'human')).toBe(true);
    expect(clipSupportsKind('idle', 'elephant')).toBe(true);
  });

  it('duplicates and deletes', () => {
    const lib = new CharacterLibrary();
    const a = lib.createFromPreset('preset_bear');
    const b = lib.duplicate(a.id, 'Bruno Copy');
    expect(b.id).not.toBe(a.id);
    expect(lib.delete(a.id)).toBe(true);
    expect(lib.get(a.id)).toBeUndefined();
    expect(lib.get(b.id)?.name).toBe('Bruno Copy');
  });
});
