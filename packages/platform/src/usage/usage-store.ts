import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, getDataRoot } from '../paths.js';

export type UsageMetric =
  | 'api_request'
  | 'project_create'
  | 'render_job'
  | 'mcp_tool_call'
  | 'storage_bytes'
  | 'auth_login';

export interface UsageEvent {
  id: string;
  metric: UsageMetric;
  userId?: string;
  projectId?: string;
  amount: number;
  metadata?: Record<string, unknown>;
  at: string;
}

export interface UsageSummary {
  from: string;
  to: string;
  totals: Record<string, number>;
  byUser: Record<string, Record<string, number>>;
  events: number;
}

interface UsageFile {
  events: UsageEvent[];
}

export class UsageStore {
  private readonly filePath: string;
  /** Serialized mutation chain — each record waits for the previous write. */
  private chain: Promise<void> = Promise.resolve();
  private closed = false;
  private lastBackgroundError: unknown;

  constructor(filePath?: string) {
    this.filePath = filePath ?? path.join(getDataRoot(), 'usage', 'usage.json');
  }

  get path(): string {
    return this.filePath;
  }

  getLastBackgroundError(): unknown {
    return this.lastBackgroundError;
  }

  clearLastBackgroundError(): void {
    this.lastBackgroundError = undefined;
  }

  private async readUnlocked(): Promise<UsageFile> {
    try {
      const raw = await fs.promises.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as UsageFile;
      if (!parsed || !Array.isArray(parsed.events)) return { events: [] };
      return parsed;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') return { events: [] };
      throw err;
    }
  }

  /**
   * Ensure parent dir exists and persist atomically (tmp + rename).
   * Retries once if the directory disappeared between mkdir and write.
   */
  private async writeUnlocked(data: UsageFile): Promise<void> {
    const dir = path.dirname(this.filePath);
    if (data.events.length > 10_000) {
      data.events = data.events.slice(-8_000);
    }
    const payload = JSON.stringify(data, null, 2);
    const tmp = `${this.filePath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;

    const attempt = async (): Promise<void> => {
      await ensureDir(dir);
      await fs.promises.writeFile(tmp, payload, 'utf8');
      await fs.promises.rename(tmp, this.filePath);
    };

    try {
      await attempt();
    } catch (err) {
      await fs.promises.unlink(tmp).catch(() => undefined);
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        await attempt();
        return;
      }
      throw err;
    }
  }

  private enqueue<T>(op: () => Promise<T>): Promise<T> {
    if (this.closed) {
      return Promise.reject(new Error('UsageStore is closed'));
    }
    const run = this.chain.then(op, op);
    this.chain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async recordUnlocked(
    input: Omit<UsageEvent, 'id' | 'at'> & { at?: string },
  ): Promise<UsageEvent> {
    const data = await this.readUnlocked();
    const event: UsageEvent = {
      id: crypto.randomUUID(),
      at: input.at ?? new Date().toISOString(),
      metric: input.metric,
      amount: input.amount,
      userId: input.userId,
      projectId: input.projectId,
      metadata: input.metadata,
    };
    data.events.push(event);
    await this.writeUnlocked(data);
    return event;
  }

  async record(input: Omit<UsageEvent, 'id' | 'at'> & { at?: string }): Promise<UsageEvent> {
    return this.enqueue(() => this.recordUnlocked(input));
  }

  /**
   * Fire-and-forget record that never becomes an unhandled rejection.
   * Failures are recorded for flush()/close() to surface; errors are logged.
   */
  recordBackground(input: Omit<UsageEvent, 'id' | 'at'> & { at?: string }): void {
    void this.enqueue(async () => {
      try {
        await this.recordUnlocked(input);
      } catch (err) {
        this.lastBackgroundError = err;
        const message = err instanceof Error ? err.message : String(err);
        console.error(`[usage] persist failed: ${message}`);
      }
    });
  }

  async summarize(opts?: { from?: string; to?: string; userId?: string }): Promise<UsageSummary> {
    await this.flush();
    const data = await this.readUnlocked();
    const fromMs = opts?.from ? Date.parse(opts.from) : 0;
    const toMs = opts?.to ? Date.parse(opts.to) : Number.POSITIVE_INFINITY;
    const filtered = data.events.filter((e) => {
      const t = Date.parse(e.at);
      if (t < fromMs || t > toMs) return false;
      if (opts?.userId && e.userId !== opts.userId) return false;
      return true;
    });

    const totals: Record<string, number> = {};
    const byUser: Record<string, Record<string, number>> = {};
    for (const event of filtered) {
      totals[event.metric] = (totals[event.metric] ?? 0) + event.amount;
      const uid = event.userId ?? 'anonymous';
      byUser[uid] ??= {};
      byUser[uid]![event.metric] = (byUser[uid]![event.metric] ?? 0) + event.amount;
    }

    return {
      from: opts?.from ?? (filtered[0]?.at ?? new Date(0).toISOString()),
      to: opts?.to ?? new Date().toISOString(),
      totals,
      byUser,
      events: filtered.length,
    };
  }

  /** Wait until all queued persistence operations finish, then surface background errors. */
  async flush(): Promise<void> {
    for (;;) {
      const snapshot = this.chain;
      await snapshot;
      if (this.chain === snapshot) break;
    }
    if (this.lastBackgroundError) {
      const err = this.lastBackgroundError;
      this.lastBackgroundError = undefined;
      throw err;
    }
  }

  /**
   * Flush pending work and reject further records.
   * Safe for process shutdown and test teardown.
   */
  async close(): Promise<void> {
    try {
      await this.flush();
    } finally {
      this.closed = true;
    }
  }
}
