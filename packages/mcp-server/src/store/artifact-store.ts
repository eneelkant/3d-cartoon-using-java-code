import { DatabaseSync } from 'node:sqlite';
import type { RenderArtifact, RenderArtifactKind } from '@cartoon/shared-types';
import { dataDir, ensureDir } from '../workspace.js';

export class ArtifactStore {
  private db: DatabaseSync | null = null;

  async init(): Promise<void> {
    if (this.db) return;
    await ensureDir(dataDir());
    this.db = new DatabaseSync(dataDir('artifacts.sqlite'));
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS render_artifacts (
        id TEXT PRIMARY KEY,
        job_id TEXT NOT NULL,
        project_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        name TEXT NOT NULL,
        relative_path TEXT NOT NULL,
        mime_type TEXT NOT NULL,
        byte_size INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        expires_at TEXT,
        meta TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_artifacts_job ON render_artifacts(job_id);
      CREATE INDEX IF NOT EXISTS idx_artifacts_project ON render_artifacts(project_id);
    `);
  }

  private requireDb(): DatabaseSync {
    if (!this.db) throw new Error('ArtifactStore not initialized');
    return this.db;
  }

  private rowToArtifact(row: Record<string, unknown>): RenderArtifact {
    return {
      id: String(row.id),
      jobId: String(row.job_id),
      projectId: String(row.project_id),
      kind: row.kind as RenderArtifactKind,
      name: String(row.name),
      relativePath: String(row.relative_path),
      mimeType: String(row.mime_type),
      byteSize: Number(row.byte_size ?? 0),
      createdAt: String(row.created_at),
      expiresAt: row.expires_at ? String(row.expires_at) : undefined,
      meta: row.meta ? (JSON.parse(String(row.meta)) as Record<string, unknown>) : undefined,
    };
  }

  async insert(artifact: RenderArtifact): Promise<RenderArtifact> {
    await this.init();
    this.requireDb()
      .prepare(
        `INSERT INTO render_artifacts (
          id, job_id, project_id, kind, name, relative_path, mime_type, byte_size, created_at, expires_at, meta
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        artifact.id,
        artifact.jobId,
        artifact.projectId,
        artifact.kind,
        artifact.name,
        artifact.relativePath,
        artifact.mimeType,
        artifact.byteSize,
        artifact.createdAt,
        artifact.expiresAt ?? null,
        artifact.meta ? JSON.stringify(artifact.meta) : null,
      );
    return artifact;
  }

  async get(id: string): Promise<RenderArtifact | undefined> {
    await this.init();
    const row = this.requireDb().prepare('SELECT * FROM render_artifacts WHERE id = ?').get(id) as
      Record<string, unknown> | undefined;
    return row ? this.rowToArtifact(row) : undefined;
  }

  async list(
    filter: { jobId?: string; projectId?: string; limit?: number } = {},
  ): Promise<RenderArtifact[]> {
    await this.init();
    let sql = 'SELECT * FROM render_artifacts';
    const params: Array<string | number> = [];
    const where: string[] = [];
    if (filter.jobId) {
      where.push('job_id = ?');
      params.push(filter.jobId);
    }
    if (filter.projectId) {
      where.push('project_id = ?');
      params.push(filter.projectId);
    }
    if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
    sql += ' ORDER BY created_at DESC LIMIT ?';
    params.push(filter.limit ?? 100);
    const rows = this.requireDb()
      .prepare(sql)
      .all(...params) as Record<string, unknown>[];
    return rows.map((r) => this.rowToArtifact(r));
  }

  async delete(id: string): Promise<boolean> {
    await this.init();
    const result = this.requireDb().prepare('DELETE FROM render_artifacts WHERE id = ?').run(id);
    return Number(result.changes ?? 0) > 0;
  }

  async close(): Promise<void> {
    this.db?.close();
    this.db = null;
  }
}

export const artifactStore = new ArtifactStore();
