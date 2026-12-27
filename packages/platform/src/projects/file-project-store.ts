import fs from 'node:fs';
import path from 'node:path';
import { ProjectStore, parseProjectJson } from '@cartoon/project-core';
import type { ProjectDocument, StylePresetId } from '@cartoon/shared-types';
import { ensureDir, getDataRoot } from '../paths.js';

const OWNER_TAG_PREFIX = 'owner:';

export function ownerTag(userId: string): string {
  return `${OWNER_TAG_PREFIX}${userId}`;
}

export function readOwnerId(project: ProjectDocument): string | undefined {
  const tag = project.metadata.tags.find((t) => t.startsWith(OWNER_TAG_PREFIX));
  return tag ? tag.slice(OWNER_TAG_PREFIX.length) : undefined;
}

/**
 * Disk-backed ProjectStore compatible with agent-orchestrator / API.
 * Persists each project as data/projects/<id>.json under CARTOON_WORKSPACE.
 */
export class FileProjectStore extends ProjectStore {
  private readonly dir: string;
  private loaded = false;
  private loading: Promise<void> | null = null;

  constructor(dir?: string) {
    super();
    this.dir = dir ?? path.join(getDataRoot(), 'projects');
  }

  private fileFor(id: string): string {
    return path.join(this.dir, `${id}.json`);
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    if (this.loading) return this.loading;
    this.loading = (async () => {
      await ensureDir(this.dir);
      const entries = await fs.promises.readdir(this.dir).catch(() => [] as string[]);
      for (const entry of entries) {
        if (!entry.endsWith('.json')) continue;
        try {
          const raw = await fs.promises.readFile(path.join(this.dir, entry), 'utf8');
          this.openRaw(parseProjectJson(raw));
        } catch {
          /* skip corrupt */
        }
      }
      this.loaded = true;
    })();
    await this.loading;
  }

  private async persist(project: ProjectDocument): Promise<void> {
    await ensureDir(this.dir);
    await fs.promises.writeFile(this.fileFor(project.metadata.id), JSON.stringify(project, null, 2), 'utf8');
  }

  async listAsync(): Promise<ProjectDocument[]> {
    await this.init();
    return super.list();
  }

  async getAsync(id: string): Promise<ProjectDocument | undefined> {
    await this.init();
    return super.get(id);
  }

  async createAsync(input: {
    name: string;
    prompt?: string;
    style?: StylePresetId;
    description?: string;
    ownerId?: string;
  }): Promise<ProjectDocument> {
    await this.init();
    const project = super.create(input);
    if (input.ownerId) {
      project.metadata.tags = [...project.metadata.tags.filter((t) => !t.startsWith(OWNER_TAG_PREFIX)), ownerTag(input.ownerId)];
      super.save(project);
    }
    await this.persist(project);
    return this.get(project.metadata.id)!;
  }

  async saveAsync(project: ProjectDocument): Promise<ProjectDocument> {
    await this.init();
    const saved = super.save(project);
    await this.persist(saved);
    return saved;
  }

  async deleteAsync(id: string): Promise<boolean> {
    await this.init();
    const ok = super.delete(id);
    if (ok) {
      await fs.promises.unlink(this.fileFor(id)).catch(() => undefined);
    }
    return ok;
  }

  /** Sync create used by orchestrator; fire-and-forget persist. */
  override create(input: {
    name: string;
    prompt?: string;
    style?: StylePresetId;
    description?: string;
  }): ProjectDocument {
    const project = super.create(input);
    void this.persist(project);
    return project;
  }

  override save(project: ProjectDocument): ProjectDocument {
    const saved = super.save(project);
    void this.persist(saved);
    return saved;
  }

  override delete(id: string): boolean {
    const ok = super.delete(id);
    if (ok) void fs.promises.unlink(this.fileFor(id)).catch(() => undefined);
    return ok;
  }
}
