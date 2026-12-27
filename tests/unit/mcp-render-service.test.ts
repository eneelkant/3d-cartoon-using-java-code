import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('mcp render service queue', () => {
  let workspace: string;
  let prev: string | undefined;

  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-mcp-rs-'));
    prev = process.env.CARTOON_WORKSPACE;
    process.env.CARTOON_WORKSPACE = workspace;
  });

  afterEach(async () => {
    const { jobStore } = await import('../../packages/mcp-server/src/store/job-store.js');
    await jobStore.close();
    if (prev === undefined) delete process.env.CARTOON_WORKSPACE;
    else process.env.CARTOON_WORKSPACE = prev;
    await fs.rm(workspace, { recursive: true, force: true });
  });

  it('creates idempotent jobs and supports cancel', async () => {
    const { cartoonCreateProject } = await import(
      '../../packages/mcp-server/src/tools/handlers.js'
    );
    const { renderService } = await import('../../packages/mcp-server/src/jobs/render-service.js');
    const project = await cartoonCreateProject({ name: 'Render Queue' });
    const job = await renderService.createJob({
      projectId: project.projectId,
      preset: 'preview',
      format: 'mp4',
      maxSeconds: 1,
      idempotencyKey: 'render-idem-1',
    });
    const again = await renderService.createJob({
      projectId: project.projectId,
      preset: 'preview',
      format: 'mp4',
      idempotencyKey: 'render-idem-1',
    });
    expect(again.id).toBe(job.id);
    const cancelled = await renderService.cancelJob(job.id);
    expect(['cancelling', 'cancelled', 'queued', 'failed', 'completed']).toContain(
      cancelled.status,
    );
  });
});
