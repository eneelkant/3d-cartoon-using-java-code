import { DEFAULT_VOICE_PROFILES } from '@cartoon/audio-engine';
import {
  ProjectArchiveSchema,
  ProjectDocumentSchema,
  type ProjectArchive,
  type ProjectDocument,
  type StylePresetId,
} from '@cartoon/shared-types';
import { createId, nowIso } from './id.js';
import { migrateProject } from './migrate.js';

export interface ProjectStoreOptions {
  storage?: Map<string, ProjectDocument>;
}

export class ProjectStore {
  private readonly storage: Map<string, ProjectDocument>;

  constructor(options: ProjectStoreOptions = {}) {
    this.storage = options.storage ?? new Map();
  }

  create(input: {
    name: string;
    prompt?: string;
    style?: StylePresetId;
    description?: string;
  }): ProjectDocument {
    const timestamp = nowIso();
    const project = ProjectDocumentSchema.parse({
      metadata: {
        id: createId('proj'),
        name: input.name,
        description: input.description ?? '',
        createdAt: timestamp,
        updatedAt: timestamp,
        schemaVersion: 1,
        tags: [],
      },
      prompt: input.prompt ?? '',
      style: input.style ?? 'classicCartoon',
      scenes: [],
      characterProfiles: [],
      timeline: { fps: 24, duration: 0, tracks: [] },
      audio: {
        clips: [],
        subtitles: [],
        masterVolume: 1,
        assets: [],
        voiceProfiles: structuredClone(DEFAULT_VOICE_PROFILES),
        dialogue: [],
        tracks: [],
        mix: {},
      },
    });
    this.storage.set(project.metadata.id, project);
    return project;
  }

  get(id: string): ProjectDocument | undefined {
    return this.storage.get(id);
  }

  list(): ProjectDocument[] {
    return [...this.storage.values()].sort((a, b) =>
      b.metadata.updatedAt.localeCompare(a.metadata.updatedAt),
    );
  }

  save(project: ProjectDocument): ProjectDocument {
    const parsed = ProjectDocumentSchema.parse({
      ...project,
      metadata: {
        ...project.metadata,
        updatedAt: nowIso(),
      },
    });
    this.storage.set(parsed.metadata.id, parsed);
    return parsed;
  }

  rename(id: string, name: string): ProjectDocument {
    const existing = this.require(id);
    return this.save({
      ...existing,
      metadata: { ...existing.metadata, name },
    });
  }

  duplicate(id: string, name?: string): ProjectDocument {
    const existing = this.require(id);
    const timestamp = nowIso();
    const copy = ProjectDocumentSchema.parse({
      ...structuredClone(existing),
      metadata: {
        ...existing.metadata,
        id: createId('proj'),
        name: name ?? `${existing.metadata.name} Copy`,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    });
    this.storage.set(copy.metadata.id, copy);
    return copy;
  }

  delete(id: string): boolean {
    return this.storage.delete(id);
  }

  exportArchive(id: string): ProjectArchive {
    const project = this.require(id);
    return ProjectArchiveSchema.parse({
      format: 'cartoon-animator-pro',
      version: 1,
      project,
    });
  }

  importArchive(raw: unknown): ProjectDocument {
    const archive = ProjectArchiveSchema.parse(raw);
    const project = migrateProject(archive.project);
    const imported = this.save({
      ...project,
      metadata: {
        ...project.metadata,
        id: createId('proj'),
        updatedAt: nowIso(),
      },
    });
    return imported;
  }

  openRaw(raw: unknown): ProjectDocument {
    const project = migrateProject(raw);
    this.storage.set(project.metadata.id, project);
    return project;
  }

  private require(id: string): ProjectDocument {
    const project = this.storage.get(id);
    if (!project) throw new Error(`Project not found: ${id}`);
    return project;
  }
}

export function serializeProject(project: ProjectDocument): string {
  return JSON.stringify(project, null, 2);
}

export function parseProjectJson(json: string): ProjectDocument {
  return migrateProject(JSON.parse(json));
}
