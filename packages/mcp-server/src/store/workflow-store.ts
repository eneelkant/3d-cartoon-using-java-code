import { DatabaseSync } from 'node:sqlite';
import type { AgentWorkflowRun, AgentWorkflowStatus } from '@cartoon/shared-types';
import { dataDir, ensureDir } from '../workspace.js';

export class WorkflowStore {
  private db: DatabaseSync | null = null;

  async init(): Promise<void> {
    if (this.db) return;
    await ensureDir(dataDir());
    this.db = new DatabaseSync(dataDir('agent-workflows.sqlite'));
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS agent_workflow_runs (
        id TEXT PRIMARY KEY,
        workflow_id TEXT NOT NULL,
        project_id TEXT,
        status TEXT NOT NULL,
        inputs TEXT NOT NULL,
        steps TEXT NOT NULL,
        render_job_id TEXT,
        outputs TEXT,
        error TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        completed_at TEXT,
        idempotency_key TEXT
      );
      CREATE UNIQUE INDEX IF NOT EXISTS idx_wf_idempotency
        ON agent_workflow_runs(idempotency_key) WHERE idempotency_key IS NOT NULL;
      CREATE INDEX IF NOT EXISTS idx_wf_status ON agent_workflow_runs(status);
      CREATE INDEX IF NOT EXISTS idx_wf_project ON agent_workflow_runs(project_id);
    `);
  }

  private requireDb(): DatabaseSync {
    if (!this.db) throw new Error('WorkflowStore not initialized');
    return this.db;
  }

  private rowToRun(row: Record<string, unknown>): AgentWorkflowRun {
    return {
      id: String(row.id),
      workflowId: row.workflow_id as AgentWorkflowRun['workflowId'],
      projectId: row.project_id ? String(row.project_id) : undefined,
      status: row.status as AgentWorkflowStatus,
      inputs: row.inputs ? (JSON.parse(String(row.inputs)) as Record<string, unknown>) : {},
      steps: row.steps ? (JSON.parse(String(row.steps)) as AgentWorkflowRun['steps']) : [],
      renderJobId: row.render_job_id ? String(row.render_job_id) : undefined,
      outputs: row.outputs
        ? (JSON.parse(String(row.outputs)) as Record<string, unknown>)
        : undefined,
      error: row.error ? String(row.error) : undefined,
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
      completedAt: row.completed_at ? String(row.completed_at) : undefined,
      idempotencyKey: row.idempotency_key ? String(row.idempotency_key) : undefined,
    };
  }

  async insert(run: AgentWorkflowRun): Promise<AgentWorkflowRun> {
    await this.init();
    if (run.idempotencyKey) {
      const existing = await this.getByIdempotencyKey(run.idempotencyKey);
      if (existing) return existing;
    }
    this.requireDb()
      .prepare(
        `INSERT INTO agent_workflow_runs (
          id, workflow_id, project_id, status, inputs, steps, render_job_id, outputs, error,
          created_at, updated_at, completed_at, idempotency_key
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .run(
        run.id,
        run.workflowId,
        run.projectId ?? null,
        run.status,
        JSON.stringify(run.inputs ?? {}),
        JSON.stringify(run.steps ?? []),
        run.renderJobId ?? null,
        run.outputs ? JSON.stringify(run.outputs) : null,
        run.error ?? null,
        run.createdAt,
        run.updatedAt,
        run.completedAt ?? null,
        run.idempotencyKey ?? null,
      );
    return run;
  }

  async update(run: AgentWorkflowRun): Promise<void> {
    await this.init();
    run.updatedAt = new Date().toISOString();
    this.requireDb()
      .prepare(
        `UPDATE agent_workflow_runs SET
          project_id=?, status=?, inputs=?, steps=?, render_job_id=?, outputs=?, error=?,
          updated_at=?, completed_at=?
         WHERE id=?`,
      )
      .run(
        run.projectId ?? null,
        run.status,
        JSON.stringify(run.inputs ?? {}),
        JSON.stringify(run.steps ?? []),
        run.renderJobId ?? null,
        run.outputs ? JSON.stringify(run.outputs) : null,
        run.error ?? null,
        run.updatedAt,
        run.completedAt ?? null,
        run.id,
      );
  }

  async get(id: string): Promise<AgentWorkflowRun | undefined> {
    await this.init();
    const row = this.requireDb()
      .prepare('SELECT * FROM agent_workflow_runs WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    return row ? this.rowToRun(row) : undefined;
  }

  async getByIdempotencyKey(key: string): Promise<AgentWorkflowRun | undefined> {
    await this.init();
    const row = this.requireDb()
      .prepare('SELECT * FROM agent_workflow_runs WHERE idempotency_key = ?')
      .get(key) as Record<string, unknown> | undefined;
    return row ? this.rowToRun(row) : undefined;
  }

  async list(limit = 50, filter?: { projectId?: string; status?: AgentWorkflowStatus }) {
    await this.init();
    let sql = 'SELECT * FROM agent_workflow_runs';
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
    return rows.map((r) => this.rowToRun(r));
  }

  async close(): Promise<void> {
    this.db?.close();
    this.db = null;
  }
}

export const workflowStore = new WorkflowStore();
