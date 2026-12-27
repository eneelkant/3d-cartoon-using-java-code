import {
  CharacterDefinitionSchema,
  type CharacterDefinition,
  type CharacterInstance,
  resolveInstanceAppearance,
} from '@cartoon/shared-types';

export const CHARACTER_FILE_FORMAT = 'cartoon-character-pro' as const;

export interface CharacterArchive {
  format: typeof CHARACTER_FILE_FORMAT;
  version: 1;
  character: CharacterDefinition;
}

export function serializeCharacter(character: CharacterDefinition): string {
  const parsed = CharacterDefinitionSchema.parse(character);
  const archive: CharacterArchive = {
    format: CHARACTER_FILE_FORMAT,
    version: 1,
    character: parsed,
  };
  return JSON.stringify(archive, null, 2);
}

export function deserializeCharacter(raw: unknown): CharacterDefinition {
  if (typeof raw === 'string') {
    raw = JSON.parse(raw) as unknown;
  }
  if (!raw || typeof raw !== 'object') throw new Error('Invalid character document');
  const doc = raw as { format?: string; character?: unknown };
  if (doc.format === CHARACTER_FILE_FORMAT && doc.character) {
    return migrateCharacter(doc.character);
  }
  return migrateCharacter(raw);
}

export function migrateCharacter(raw: unknown): CharacterDefinition {
  if (!raw || typeof raw !== 'object') throw new Error('Invalid character');
  const obj = raw as { version?: number; id?: string; kind?: string; name?: string };
  if (!obj.id || !obj.kind || !obj.name) throw new Error('Character missing id/kind/name');
  const version = obj.version ?? 1;
  if (version > 1) throw new Error(`Unsupported character version: ${version}`);
  return CharacterDefinitionSchema.parse({
    ...obj,
    version: 1,
  });
}

export function definitionToInstance(
  definition: CharacterDefinition,
  sceneLocal: Partial<CharacterInstance> & { id: string },
): CharacterInstance {
  return {
    id: sceneLocal.id,
    kind: definition.kind,
    name: sceneLocal.name ?? definition.name,
    libraryCharacterId: definition.id,
    appearance: resolveInstanceAppearance(
      {
        id: sceneLocal.id,
        kind: definition.kind,
        name: definition.name,
        appearance: definition.appearance,
        expression: definition.defaultExpression,
        action: definition.defaultAction,
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        actionStart: 0,
        actionDuration: 2,
      },
      definition,
    ),
    appearanceOverride: sceneLocal.appearanceOverride,
    position: sceneLocal.position ?? { x: 0, y: 0, z: 0 },
    rotation: sceneLocal.rotation ?? { x: 0, y: 0, z: 0 },
    expression: sceneLocal.expression ?? definition.defaultExpression,
    action: sceneLocal.action ?? definition.defaultAction,
    actionStart: sceneLocal.actionStart ?? 0,
    actionDuration: sceneLocal.actionDuration ?? 2,
  };
}
