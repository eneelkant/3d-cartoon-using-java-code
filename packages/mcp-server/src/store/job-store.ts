import { DatabaseSync } from 'node:sqlite';
import type { RenderJob, RenderJobStatus } from '../jobs/types.js';
import { ACTIVE_JOB_STATUSES, PRIORITY_WEIGHT } from '../jobs/types.js';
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
    this.migrate();
  }

  private migrate(): void {
    const db = this.requireDb();
    const cols = (
      db.prepare(`PRAGMA table_info(render_jobs)`).all() as Array<{ name: string }>
    ).map((c) => c.name);
    const add = (name: string, ddl: string) => {
      if (!cols.includes(name)) db.exec(`ALTER TABLE render_jobs ADD COLUMN ${ddl}`);
    };
    add('film_id', 'film_id TEXT');
    add('shot_id', 'shot_id TEXT');
    add('frame_start', 'frame_start INTEGER');
    add('frame_end', 'frame_end INTEGER');
    add('profile_id', "profile_id TEXT DEFAULT 'preview'");
    add('include_audio', 'include_audio INTEGER NOT NULL DEFAULT 1');
    add('burn_subtitles', 'burn_subtitles INTEGER NOT NULL DEFAULT 1');
    add('priority', "priority TEXT NOT NULL DEFAULT 'normal'");
    add('current_frame', 'current_frame INTEGER NOT NULL DEFAULT 0');
    add('total_frames', 'total_frames INTEGER NOT NULL DEFAULT 0');
    add('estimated_remaining_sec', 'estimated_remaining_sec REAL');
    add('worker_id', 'worker_id TEXT');
    add('lease_expires_at', 'lease_expires_at TEXT');
    add('retry_count', 'retry_count INTEGER NOT NULL DEFAULT 0');
    add('max_retries', 'max_retries INTEGER NOT NULL DEFAULT 2');
    add('error_class', 'error_class TEXT');
    add('log_relative_path', 'log_relative_path TEXT');
    add('artifact_ids', "artifact_ids TEXT DEFAULT '[]'");
    db.exec(`CREATE INDEX IF NOT EXISTS idx_jobs_priority ON render_jobs(priority, created_at)`);
  }

  private requireDb(): DatabaseSync {
    if (!this.db) throw new Error('JobStore not initialized');
    return this.db;
  }

  private rowToJob(row: Record<string, unknown>): RenderJob {
    let artifactIds: string[] = [];
    try {
      artifactIds = row.artifact_ids ? (JSON.parse(String(row.artifact_ids)) as string[]) : [];
    } catch {
      artifactIds = [];
    }
    return {
      id: String(row.id),
      projectId: String(row.project_id),
      filmId: row.film_id ? String(row.film_id) : undefined,
      sceneId: row.scene_id ? String(row.scene_id) : undefined,
      shotId: row.shot_id ? String(row.shot_id) : undefined,
      frameStart: row.frame_start == null ? undefined : Number(row.frame_start),
      frameEnd: row.frame_end == null ? undefined : Number(row.frame_end),
      preset: (row.preset as RenderJob['preset']) ?? 'preview',
      profileId: (row.profile_id as RenderJob['profileId']) ?? 'preview',
      format: row.format as RenderJob['format'],
      includeAudio: row.include_audio == null ? true : Boolean(row.include_audio),
      burnSubtitles: row.burn_subtitles == null ? true : Boolean(row.burn_subtitles),
      maxSeconds: row.max_seconds == null ? undefined : Number(row.max_seconds),
      priority: (row.priority as RenderJob['priority']) ?? 'normal',
      idempotencyKey: row.idempotency_key ? String(row.idempotency_key) : undefined,
      status: row.status as RenderJobStatus,
      progress: Number(row.progress ?? 0),
      stage: String(row.stage ?? row.status),
      currentFrame: Number(row.current_frame ?? 0),
      totalFrames: Number(row.total_frames ?? 0),
      estimatedRemainingSec:
        row.estimated_remaining_sec == null ? undefined : Number(row.estimated_remaining_sec),
      workerId: row.worker_id ? String(row.worker_id) : undefined,
      leaseExpiresAt: row.lease_expires_at ? String(row.lease_expires_at) : undefined,
      retryCount: Number(row.retry_count ?? 0),
      maxRetries: Number(row.max_retries ?? 2),
      createdAt: String(row.created_at),
      startedAt: row.started_at ? String(row.started_at) : undefined,
      completedAt: row.completed_at ? String(row.completed_at) : undefined,
      error: row.error ? String(row.error) : undefined,
      errorCategory: row.error_category ? String(row.error_category) : undefined,
      errorClass: row.error_class ? String(row.error_class) : undefined,
      logRelativePath: row.log_relative_path ? String(row.log_relative_path) : undefined,
      outputPath: row.output_path ? String(row.output_path) : undefined,
      outputMeta: row.output_meta ? JSON.parse(String(row.output_meta)) : undefined,
      artifactIds,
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
          error_category, output_path, output_meta, cancel_requested,
          film_id, shot_id, frame_start, frame_end, profile_id, include_audio, burn_subtitles,
          priority, current_frame, total_frames, estimated_remaining_sec, worker_id,
          lease_expires_at, retry_count, max_retries, error_class, log_relative_path, artifact_ids
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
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
        job.filmId ?? null,
        job.shotId ?? null,
        job.frameStart ?? null,
        job.frameEnd ?? null,
        job.profileId,
        job.includeAudio ? 1 : 0,
        job.burnSubtitles ? 1 : 0,
        job.priority,
        job.currentFrame,
        job.totalFrames,
        job.estimatedRemainingSec ?? null,
        job.workerId ?? null,
        job.leaseExpiresAt ?? null,
        job.retryCount,
        job.maxRetries,
        job.errorClass ?? null,
        job.logRelativePath ?? null,
        JSON.stringify(job.artifactIds ?? []),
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
          error = ?, error_category = ?, output_path = ?, output_meta = ?, cancel_requested = ?,
          current_frame = ?, total_frames = ?, estimated_remaining_sec = ?, worker_id = ?,
          lease_expires_at = ?, retry_count = ?, error_class = ?, log_relative_path = ?,
          artifact_ids = ?, priority = ?, include_audio = ?, burn_subtitles = ?, profile_id = ?,
          preset = ?, format = ?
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
        job.currentFrame,
        job.totalFrames,
        job.estimatedRemainingSec ?? null,
        job.workerId ?? null,
        job.leaseExpiresAt ?? null,
        job.retryCount,
        job.errorClass ?? null,
        job.logRelativePath ?? null,
        JSON.stringify(job.artifactIds ?? []),
        job.priority,
        job.includeAudio ? 1 : 0,
        job.burnSubtitles ? 1 : 0,
        job.profileId,
        job.preset,
        job.format,
        job.id,
      );
  }

  async get(id: string): Promise<RenderJob | undefined> {
    await this.init();
    const row = this.requireDb().prepare('SELECT * FROM render_jobs WHERE id = ?').get(id) as
      Record<string, unknown> | undefined;
    return row ? this.rowToJob(row) : undefined;
  }

  async getByIdempotencyKey(key: string): Promise<RenderJob | undefined> {
    await this.init();
    const row = this.requireDb()
      .prepare('SELECT * FROM render_jobs WHERE idempotency_key = ?')
      .get(key) as Record<string, unknown> | undefined;
    return row ? this.rowToJob(row) : undefined;
  }

  async list(
    limit = 50,
    filter?: { projectId?: string; status?: RenderJobStatus },
  ): Promise<RenderJob[]> {
    await this.init();
    let sql = 'SELECT * FROM render_jobs';
    const params: Array<string | number> = [];
    const where: string[] = [];
    if (filter?.projectId) {
      where.push('project_id = ?');
      params.push(filter.projectId);
    }
    if (filter?.status) {
      where.push('status = ?');
      params.push(filter.status);
    }
    if (where.length) sql += ` WHERE ${where.join(' AND ')}`;
    sql += ' ORDER BY created_at DESC LIMIT ?';
    params.push(limit);
    const rows = this.requireDb()
      .prepare(sql)
      .all(...params) as Record<string, unknown>[];
    return rows.map((r) => this.rowToJob(r));
  }

  /** Next queued job by priority then created_at. */
  async nextQueued(): Promise<RenderJob | undefined> {
    await this.init();
    const rows = this.requireDb()
      .prepare(`SELECT * FROM render_jobs WHERE status = 'queued' ORDER BY created_at ASC`)
      .all() as Record<string, unknown>[];
    if (!rows.length) return undefined;
    const jobs = rows.map((r) => this.rowToJob(r));
    jobs.sort((a, b) => {
      const pw = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (pw !== 0) return pw;
      return a.createdAt.localeCompare(b.createdAt);
    });
    return jobs[0];
  }

  async countActive(): Promise<number> {
    await this.init();
    const placeholders = ACTIVE_JOB_STATUSES.map(() => '?').join(',');
    const row = this.requireDb()
      .prepare(`SELECT COUNT(*) AS c FROM render_jobs WHERE status IN (${placeholders})`)
      .get(...ACTIVE_JOB_STATUSES) as { c: number };
    return Number(row.c);
  }

  /** Re-queue abandoned non-terminal jobs after crash (expired lease or stuck running). */
  async recoverAbandoned(nowIso: string): Promise<number> {
    await this.init();
    const active = await this.list(200);
    let recovered = 0;
    for (const job of active) {
      if (!ACTIVE_JOB_STATUSES.includes(job.status) || job.status === 'queued') continue;
      if (job.status === 'cancelling') {
        job.status = 'cancelled';
        job.stage = 'cancelled';
        job.completedAt = nowIso;
        job.workerId = undefined;
        job.leaseExpiresAt = undefined;
        await this.update(job);
        recovered += 1;
        continue;
      }
      const leaseExpired =
        !job.leaseExpiresAt || Date.parse(job.leaseExpiresAt) <= Date.parse(nowIso);
      if (leaseExpired) {
        job.status = 'queued';
        job.stage = 'queued';
        job.workerId = undefined;
        job.leaseExpiresAt = undefined;
        job.progress = Math.min(job.progress, 0.05);
        job.error = undefined;
        await this.update(job);
        recovered += 1;
      }
    }
    return recovered;
  }

  async delete(id: string): Promise<boolean> {
    await this.init();
    const result = this.requireDb().prepare('DELETE FROM render_jobs WHERE id = ?').run(id);
    return Number(result.changes ?? 0) > 0;
  }

  async close(): Promise<void> {
    this.db?.close();
    this.db = null;
  }
}

export const jobStore = new JobStore();
