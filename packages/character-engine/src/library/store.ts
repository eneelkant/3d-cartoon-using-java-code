import {
  CharacterAppearanceSchema,
  CharacterDefinitionSchema,
  categoryForKind,
  type CharacterDefinition,
  type CharacterKind,
} from '@cartoon/shared-types';
import { DEFAULT_APPEARANCES } from '../defaults.js';
import { createDefinitionFromPreset } from '../presets/catalog.js';
import {
  deserializeCharacter,
  migrateCharacter,
  serializeCharacter,
} from '../serialization/character-io.js';
import { parseCharacterPrompt } from '../nl/parse-character-prompt.js';

function nowIso(): string {
  return new Date().toISOString();
}

function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export class CharacterLibrary {
  private readonly storage = new Map<string, CharacterDefinition>();

  list(filter?: { query?: string; kind?: CharacterKind; tag?: string }): CharacterDefinition[] {
    let items = [...this.storage.values()];
    if (filter?.kind) items = items.filter((c) => c.kind === filter.kind);
    if (filter?.tag) items = items.filter((c) => c.tags.includes(filter.tag!));
    if (filter?.query) {
      const q = filter.query.toLowerCase();
      items = items.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.tags.some((t) => t.includes(q)),
      );
    }
    return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  get(id: string): CharacterDefinition | undefined {
    return this.storage.get(id);
  }

  require(id: string): CharacterDefinition {
    const c = this.get(id);
    if (!c) throw new Error(`Unknown character: ${id}`);
    return c;
  }

  save(character: CharacterDefinition): CharacterDefinition {
    const parsed = CharacterDefinitionSchema.parse({
      ...character,
      updatedAt: nowIso(),
    });
    this.storage.set(parsed.id, parsed);
    return parsed;
  }

  createFromPreset(presetId: string, name?: string): CharacterDefinition {
    const id = createId('charlib');
    const ts = nowIso();
    const def = createDefinitionFromPreset(presetId, {
      id,
      name,
      createdAt: ts,
      updatedAt: ts,
    });
    return this.save(def);
  }

  createFromPrompt(prompt: string, name?: string): CharacterDefinition {
    const parsed = parseCharacterPrompt(prompt);
    const id = createId('charlib');
    const ts = nowIso();
    return this.save({
      id,
      version: 1,
      name: name ?? parsed.name,
      description: parsed.description,
      kind: parsed.kind,
      category: categoryForKind(parsed.kind),
      tags: parsed.tags,
      appearance: parsed.appearance,
      defaultAction: 'idle',
      defaultExpression: 'neutral',
      source: 'procedural',
      createdAt: ts,
      updatedAt: ts,
    });
  }

  create(input: {
    name: string;
    kind: CharacterKind;
    description?: string;
    tags?: string[];
    appearance?: CharacterDefinition['appearance'];
  }): CharacterDefinition {
    const ts = nowIso();
    return this.save({
      id: createId('charlib'),
      version: 1,
      name: input.name,
      description: input.description ?? '',
      kind: input.kind,
      category: categoryForKind(input.kind),
      tags: input.tags ?? [],
      appearance: CharacterAppearanceSchema.parse({
        ...DEFAULT_APPEARANCES[input.kind],
        ...input.appearance,
      }),
      defaultAction: 'idle',
      defaultExpression: 'neutral',
      source: 'procedural',
      createdAt: ts,
      updatedAt: ts,
    });
  }

  update(id: string, patch: Partial<CharacterDefinition>): CharacterDefinition {
    const existing = this.require(id);
    return this.save({
      ...existing,
      ...patch,
      id: existing.id,
      createdAt: existing.createdAt,
    });
  }

  duplicate(id: string, name?: string): CharacterDefinition {
    const existing = this.require(id);
    const ts = nowIso();
    return this.save({
      ...structuredClone(existing),
      id: createId('charlib'),
      name: name ?? `${existing.name} Copy`,
      createdAt: ts,
      updatedAt: ts,
    });
  }

  delete(id: string): boolean {
    return this.storage.delete(id);
  }

  importJson(raw: unknown): CharacterDefinition {
    const def = deserializeCharacter(raw);
    return this.save({ ...def, id: def.id || createId('charlib'), updatedAt: nowIso() });
  }

  exportJson(id: string): string {
    return serializeCharacter(this.require(id));
  }

  loadMany(items: CharacterDefinition[]): void {
    for (const item of items) {
      this.storage.set(item.id, migrateCharacter(item));
    }
  }

  clear(): void {
    this.storage.clear();
  }
}
