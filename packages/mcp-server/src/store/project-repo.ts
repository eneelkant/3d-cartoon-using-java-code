import fs from 'node:fs/promises';
import path from 'node:path';
import {
  ProjectArchiveSchema,
  ProjectDocumentSchema,
  type ProjectArchive,
  type ProjectDocument,
  type StylePresetId,
} from '@cartoon/shared-types';
import { ProjectStore, createId, nowIso, parseProjectJson } from '@cartoon/project-core';
import { dataDir, ensureDir, resolveWorkspacePath } from '../workspace.js';

/** Disk-backed project repository wrapping ProjectStore for MCP. */
export class ProjectRepository {
  private readonly memory = new ProjectStore();
  private loaded = false;

  private projectsDir(): string {
    return dataDir('projects');
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    await ensureDir(this.projectsDir());
    const entries = await fs.readdir(this.projectsDir()).catch(() => []);
    for (const entry of entries) {
      if (!entry.endsWith('.json')) continue;
      const raw = await fs.readFile(path.join(this.projectsDir(), entry), 'utf8');
      const project = parseProjectJson(raw);
      this.memory.openRaw(project);
    }
    this.loaded = true;
  }

  private async persist(project: ProjectDocument): Promise<void> {
    await ensureDir(this.projectsDir());
    const file = path.join(this.projectsDir(), `${project.metadata.id}.json`);
    await fs.writeFile(file, JSON.stringify(project, null, 2), 'utf8');
  }

  async create(input: {
    name: string;
    prompt?: string;
    style?: StylePresetId;
    description?: string;
    idempotencyKey?: string;
  }): Promise<ProjectDocument> {
    await this.init();
    if (input.idempotencyKey) {
      const existing = this.memory
        .list()
        .find((p) => p.metadata.tags.includes(`idempotency:${input.idempotencyKey}`));
      if (existing) return existing;
    }
    const project = this.memory.create(input);
    if (input.idempotencyKey) {
      project.metadata.tags = [...project.metadata.tags, `idempotency:${input.idempotencyKey}`];
      this.memory.save(project);
    }
    await this.persist(project);
    return project;
  }

  async save(project: ProjectDocument): Promise<ProjectDocument> {
    await this.init();
    const saved = this.memory.save(project);
    await this.persist(saved);
    return saved;
  }

  async get(id: string): Promise<ProjectDocument | undefined> {
    await this.init();
    return this.memory.get(id);
  }

  async require(id: string): Promise<ProjectDocument> {
    const project = await this.get(id);
    if (!project) throw new Error(`Unknown project: ${id}`);
    return project;
  }

  async list(): Promise<ProjectDocument[]> {
    await this.init();
    return this.memory.list();
  }

  async rename(id: string, name: string): Promise<ProjectDocument> {
    await this.init();
    const renamed = this.memory.rename(id, name);
    await this.persist(renamed);
    return renamed;
  }

  async duplicate(id: string, name?: string): Promise<ProjectDocument> {
    await this.init();
    const copy = this.memory.duplicate(id, name);
    await this.persist(copy);
    return copy;
  }

  async delete(id: string): Promise<boolean> {
    await this.init();
    const ok = this.memory.delete(id);
    if (ok) {
      await fs.unlink(path.join(this.projectsDir(), `${id}.json`)).catch(() => undefined);
    }
    return ok;
  }

  async exportArchive(id: string, filename: string): Promise<{ path: string; archive: ProjectArchive }> {
    await this.init();
    const archive = this.memory.exportArchive(id);
    const outPath = resolveWorkspacePath('exports', filename);
    await ensureDir(resolveWorkspacePath('exports'));
    await fs.writeFile(outPath, JSON.stringify(archive, null, 2), 'utf8');
    return { path: outPath, archive };
  }

  async importArchive(raw: unknown): Promise<ProjectDocument> {
    await this.init();
    const archive = ProjectArchiveSchema.parse(raw);
    const imported = this.memory.importArchive(archive);
    await this.persist(imported);
    return imported;
  }

  async openRaw(raw: unknown): Promise<ProjectDocument> {
    await this.init();
    const project = ProjectDocumentSchema.parse(raw);
    const opened = this.memory.openRaw({
      ...project,
      metadata: { ...project.metadata, id: project.metadata.id || createId('proj'), updatedAt: nowIso() },
    });
    await this.persist(opened);
    return opened;
  }
}

export const projectRepo = new ProjectRepository();
