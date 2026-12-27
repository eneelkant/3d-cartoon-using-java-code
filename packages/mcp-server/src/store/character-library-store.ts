import fs from 'node:fs/promises';
import path from 'node:path';
import {
  CharacterLibrary,
  deserializeCharacter,
  serializeCharacter,
} from '@cartoon/character-engine';
import type { CharacterDefinition } from '@cartoon/shared-types';
import { dataDir, ensureDir } from '../workspace.js';

export class DiskCharacterLibrary {
  readonly memory = new CharacterLibrary();
  private loaded = false;

  private dir(): string {
    return dataDir('characters');
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    await ensureDir(this.dir());
    const entries = await fs.readdir(this.dir()).catch(() => []);
    const loaded: CharacterDefinition[] = [];
    for (const entry of entries) {
      if (!entry.endsWith('.json')) continue;
      const raw = await fs.readFile(path.join(this.dir(), entry), 'utf8');
      loaded.push(deserializeCharacter(raw));
    }
    this.memory.loadMany(loaded);
    this.loaded = true;
  }

  private async persist(character: CharacterDefinition): Promise<void> {
    await ensureDir(this.dir());
    await fs.writeFile(
      path.join(this.dir(), `${character.id}.json`),
      serializeCharacter(character),
      'utf8',
    );
  }

  async list(filter?: Parameters<CharacterLibrary['list']>[0]) {
    await this.init();
    return this.memory.list(filter);
  }

  async get(id: string) {
    await this.init();
    return this.memory.get(id);
  }

  async require(id: string) {
    await this.init();
    return this.memory.require(id);
  }

  async save(character: CharacterDefinition) {
    await this.init();
    const saved = this.memory.save(character);
    await this.persist(saved);
    return saved;
  }

  async createFromPreset(presetId: string, name?: string) {
    await this.init();
    const created = this.memory.createFromPreset(presetId, name);
    await this.persist(created);
    return created;
  }

  async createFromPrompt(prompt: string, name?: string) {
    await this.init();
    const created = this.memory.createFromPrompt(prompt, name);
    await this.persist(created);
    return created;
  }

  async create(input: Parameters<CharacterLibrary['create']>[0]) {
    await this.init();
    const created = this.memory.create(input);
    await this.persist(created);
    return created;
  }

  async update(id: string, patch: Partial<CharacterDefinition>) {
    await this.init();
    const updated = this.memory.update(id, patch);
    await this.persist(updated);
    return updated;
  }

  async duplicate(id: string, name?: string) {
    await this.init();
    const dup = this.memory.duplicate(id, name);
    await this.persist(dup);
    return dup;
  }

  async delete(id: string) {
    await this.init();
    const ok = this.memory.delete(id);
    if (ok) {
      await fs.unlink(path.join(this.dir(), `${id}.json`)).catch(() => undefined);
    }
    return ok;
  }

  async importJson(raw: unknown) {
    await this.init();
    const imported = this.memory.importJson(raw);
    await this.persist(imported);
    return imported;
  }

  async exportJson(id: string) {
    await this.init();
    return this.memory.exportJson(id);
  }
}

export const characterLibraryStore = new DiskCharacterLibrary();
