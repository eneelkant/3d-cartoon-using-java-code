import { DatabaseSync } from 'node:sqlite';
import type { RenderJob, RenderJobStatus } from '../jobs/types.js';
import { dataDir, ensureDir } from '../workspace.js';

export class JobStore {
  private db: DatabaseSync | null = null;

  async init(): Promise<void> {
    if (this.db) return;
    await ensureDir(dataDir());
    const dbPath = dataDir('jobs.sqlite');
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS render_jobs (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        scene_id TEXT,
        preset TEXT NOT NULL,
        format TEXT NOT NULL,
        max_seconds REAL,
        idempotency_key TEXT,
        status TEXT NOT NULL,
        progress REAL NOT NULL,
        stage TEXT NOT NULL,
        created_at TEXT NOT NULL,
        started_at TEXT,
        completed_at TEXT,
        error TEXT,
        error_category TEXT,
        output_path TEXT,
        output_meta TEXT,
        cancel_requested INTEGER NOT NULL DEFAULT 0
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_jobs_idempotency
        ON render_jobs(idempotency_key) WHERE idempotency_key IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_jobs_status ON render_jobs(status);
    `);
  }

  private requireDb(): DatabaseSync {
    if (!this.db) throw new Error('JobStore not initialized');
    return this.db;
  }

  private rowToJob(row: Record<string, unknown>): RenderJob {
    return {
      id: String(row.id),
      projectId: String(row.project_id),
      sceneId: row.scene_id ? String(row.scene_id) : undefined,
      preset: row.preset as RenderJob['preset'],
      format: row.format as RenderJob['format'],
      maxSeconds: row.max_seconds == null ? undefined : Number(row.max_seconds),
      idempotencyKey: row.idempotency_key ? String(row.idempotency_key) : undefined,
      status: row.status as RenderJobStatus,
      progress: Number(row.progress ?? 0),
      stage: String(row.stage ?? row.status),
      createdAt: String(row.created_at),
      startedAt: row.started_at ? String(row.started_at) : undefined,
      completedAt: row.completed_at ? String(row.completed_at) : undefined,
      error: row.error ? String(row.error) : undefined,
      errorCategory: row.error_category ? String(row.error_category) : undefined,
      outputPath: row.output_path ? String(row.output_path) : undefined,
      outputMeta: row.output_meta ? JSON.parse(String(row.output_meta)) : undefined,
      cancelRequested: Boolean(row.cancel_requested),
    };
  }

  async insert(job: RenderJob): Promise<RenderJob> {
    await this.init();
    const db = this.requireDb();
    try {
      db.prepare(
        `INSERT INTO render_jobs (
          id, project_id, scene_id, preset, format, max_seconds, idempotency_key,
          status, progress, stage, created_at, started_at, completed_at, error,
          error_category, output_path, output_meta, cancel_requested
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        job.id,
        job.projectId,
        job.sceneId ?? null,
        job.preset,
        job.format,
        job.maxSeconds ?? null,
        job.idempotencyKey ?? null,
        job.status,
        job.progress,
        job.stage,
        job.createdAt,
        job.startedAt ?? null,
        job.completedAt ?? null,
        job.error ?? null,
        job.errorCategory ?? null,
        job.outputPath ?? null,
        job.outputMeta ? JSON.stringify(job.outputMeta) : null,
        job.cancelRequested ? 1 : 0,
      );
      return job;
    } catch (error) {
      if (job.idempotencyKey && String(error).includes('UNIQUE')) {
        const existing = await this.getByIdempotencyKey(job.idempotencyKey);
        if (existing) return existing;
      }
      throw error;
    }
  }

  async update(job: RenderJob): Promise<void> {
    await this.init();
    this.requireDb()
      .prepare(
        `UPDATE render_jobs SET
          status = ?, progress = ?, stage = ?, started_at = ?, completed_at = ?,
          error = ?, error_category = ?, output_path = ?, output_meta = ?, cancel_requested = ?
        WHERE id = ?`,
      )
      .run(
        job.status,
        job.progress,
        job.stage,
        job.startedAt ?? null,
        job.completedAt ?? null,
        job.error ?? null,
        job.errorCategory ?? null,
        job.outputPath ?? null,
        job.outputMeta ? JSON.stringify(job.outputMeta) : null,
        job.cancelRequested ? 1 : 0,
        job.id,
      );
  }

  async get(id: string): Promise<RenderJob | undefined> {
    await this.init();
    const row = this.requireDb()
      .prepare('SELECT * FROM render_jobs WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    return row ? this.rowToJob(row) : undefined;
  }

  async getByIdempotencyKey(key: string): Promise<RenderJob | undefined> {
    await this.init();
    const row = this.requireDb()
      .prepare('SELECT * FROM render_jobs WHERE idempotency_key = ?')
      .get(key) as Record<string, unknown> | undefined;
    return row ? this.rowToJob(row) : undefined;
  }

  async list(limit = 50): Promise<RenderJob[]> {
    await this.init();
    const rows = this.requireDb()
      .prepare('SELECT * FROM render_jobs ORDER BY created_at DESC LIMIT ?')
      .all(limit) as Record<string, unknown>[];
    return rows.map((r) => this.rowToJob(r));
  }

  async countActive(): Promise<number> {
    await this.init();
    const row = this.requireDb()
      .prepare(
        `SELECT COUNT(*) AS c FROM render_jobs WHERE status IN (
          'queued','validating','preparing','rendering','encoding','validating_output','cancelling'
        )`,
      )
      .get() as { c: number };
    return Number(row.c);
  }

  async close(): Promise<void> {
    this.db?.close();
    this.db = null;
  }
}

export const jobStore = new JobStore();
