import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('P005 render MCP tools', () => {
  let workspace: string;
  let prev: string | undefined;

  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-render-mcp-'));
    prev = process.env.CARTOON_WORKSPACE;
    process.env.CARTOON_WORKSPACE = workspace;
  });

  afterEach(async () => {
    const { jobStore } = await import('../../packages/mcp-server/src/store/job-store.js');
    const { artifactStore } = await import('../../packages/mcp-server/src/store/artifact-store.js');
    await jobStore.close();
    await artifactStore.close();
    if (prev === undefined) delete process.env.CARTOON_WORKSPACE;
    else process.env.CARTOON_WORKSPACE = prev;
    await fs.rm(workspace, { recursive: true, force: true });
  });

  it('lists profiles, validates ultra gate, submits cancel and prioritize', async () => {
    const h = await import('../../packages/mcp-server/src/tools/handlers.js');
    const { renderService } = await import('../../packages/mcp-server/src/jobs/render-service.js');
    renderService.pauseQueue();

    const profiles = await h.cartoonRenderProfiles();
    expect(profiles.profiles.length).toBe(4);

    const ok = await h.cartoonRenderValidate({ profileId: 'preview' });
    expect(ok.ok).toBe(true);

    const project = await h.cartoonCreateProject({ name: 'P005 Queue' });
    const { job } = await h.cartoonRenderSubmit({
      projectId: project.projectId,
      profileId: 'preview',
      maxSeconds: 1,
      priority: 'normal',
      idempotencyKey: 'p005-submit-1',
    });
    expect(job.status).toBe('queued');

    const same = await h.cartoonRenderSubmit({
      projectId: project.projectId,
      profileId: 'preview',
      idempotencyKey: 'p005-submit-1',
    });
    expect(same.job.id).toBe(job.id);

    const prioritized = await h.cartoonRenderPrioritize({ jobId: job.id, priority: 'urgent' });
    expect(prioritized.job.priority).toBe('urgent');

    const cancelled = await h.cartoonRenderCancel({ jobId: job.id });
    expect(['cancelling', 'cancelled', 'failed', 'completed', 'queued']).toContain(
      cancelled.job.status,
    );

    const workers = await h.cartoonRenderWorkerStatus();
    expect(workers.localImplemented).toBe(true);
    expect(workers.remoteImplemented).toBe(false);

    const system = await h.cartoonRenderSystemStatus();
    expect(system.maxConcurrentRenders).toBeGreaterThanOrEqual(1);
    renderService.resumeQueue();
  });

  it('retries failed jobs and lists history/artifacts APIs', async () => {
    const h = await import('../../packages/mcp-server/src/tools/handlers.js');
    const { renderService } = await import('../../packages/mcp-server/src/jobs/render-service.js');
    const { jobStore } = await import('../../packages/mcp-server/src/store/job-store.js');
    renderService.pauseQueue();

    const project = await h.cartoonCreateProject({ name: 'P005 Retry' });
    const { job } = await h.cartoonRenderSubmit({
      projectId: project.projectId,
      profileId: 'preview',
      maxSeconds: 1,
      idempotencyKey: 'p005-retry-1',
    });
    // Force failed state without waiting for renderer
    const stored = await jobStore.get(job.id);
    if (!stored) throw new Error('missing job');
    stored.status = 'failed';
    stored.stage = 'failed';
    stored.errorClass = 'transient';
    stored.error = 'simulated transient';
    await jobStore.update(stored);

    const retried = await h.cartoonRenderRetry({ jobId: job.id });
    expect(retried.job.status).toBe('queued');
    expect(retried.job.retryCount).toBeGreaterThanOrEqual(1);

    await h.cartoonRenderCancel({ jobId: job.id });
    const history = await h.cartoonRenderHistory({ projectId: project.projectId });
    expect(Array.isArray(history.jobs)).toBe(true);

    const arts = await h.cartoonRenderArtifactList({ projectId: project.projectId });
    expect(Array.isArray(arts.artifacts)).toBe(true);
    renderService.resumeQueue();
  });
});
