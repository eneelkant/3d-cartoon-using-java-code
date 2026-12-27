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

  constructor(filePath?: string) {
    this.filePath = filePath ?? path.join(getDataRoot(), 'usage', 'usage.json');
  }

  private async read(): Promise<UsageFile> {
    try {
      return JSON.parse(await fs.promises.readFile(this.filePath, 'utf8')) as UsageFile;
    } catch {
      return { events: [] };
    }
  }

  private async write(data: UsageFile): Promise<void> {
    await ensureDir(path.dirname(this.filePath));
    // Cap file growth for local-first metering
    if (data.events.length > 10_000) {
      data.events = data.events.slice(-8_000);
    }
    await fs.promises.writeFile(this.filePath, JSON.stringify(data, null, 2), 'utf8');
  }

  async record(input: Omit<UsageEvent, 'id' | 'at'> & { at?: string }): Promise<UsageEvent> {
    const data = await this.read();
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
    await this.write(data);
    return event;
  }

  async summarize(opts?: { from?: string; to?: string; userId?: string }): Promise<UsageSummary> {
    const data = await this.read();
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
}
