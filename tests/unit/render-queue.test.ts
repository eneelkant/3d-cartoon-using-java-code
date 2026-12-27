import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { RenderJob } from '../../packages/mcp-server/src/jobs/types.js';
import { PRIORITY_WEIGHT } from '../../packages/mcp-server/src/jobs/types.js';

describe('render queue ordering and workers', () => {
  let workspace: string;
  let prev: string | undefined;

  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-rq-'));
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

  function baseJob(partial: Partial<RenderJob> & { id: string }): RenderJob {
    return {
      projectId: 'proj_1',
      preset: 'preview',
      profileId: 'preview',
      format: 'mp4',
      includeAudio: true,
      burnSubtitles: true,
      priority: 'normal',
      status: 'queued',
      progress: 0,
      stage: 'queued',
      currentFrame: 0,
      totalFrames: 0,
      retryCount: 0,
      maxRetries: 2,
      artifactIds: [],
      createdAt: new Date().toISOString(),
      cancelRequested: false,
      ...partial,
    };
  }

  it('orders nextQueued by priority then createdAt', async () => {
    const { JobStore } = await import('../../packages/mcp-server/src/store/job-store.js');
    const store = new JobStore();
    const older = baseJob({
      id: 'job_low',
      priority: 'low',
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    const urgent = baseJob({
      id: 'job_urgent',
      priority: 'urgent',
      createdAt: '2026-01-02T00:00:00.000Z',
    });
    await store.insert(older);
    await store.insert(urgent);
    const next = await store.nextQueued();
    expect(next?.id).toBe('job_urgent');
    expect(PRIORITY_WEIGHT.urgent).toBeLessThan(PRIORITY_WEIGHT.low);
    await store.close();
  });

  it('recovers abandoned jobs and registers local worker', async () => {
    const { JobStore } = await import('../../packages/mcp-server/src/store/job-store.js');
    const { ensureLocalWorker, workerSystemStatus } =
      await import('../../packages/mcp-server/src/jobs/workers.js');
    const store = new JobStore();
    await store.insert(
      baseJob({
        id: 'job_stuck',
        status: 'rendering',
        stage: 'rendering',
        workerId: 'dead-worker',
        leaseExpiresAt: new Date(Date.now() - 60_000).toISOString(),
      }),
    );
    const n = await store.recoverAbandoned(new Date().toISOString());
    expect(n).toBeGreaterThanOrEqual(1);
    const recovered = await store.get('job_stuck');
    expect(recovered?.status).toBe('queued');
    const worker = ensureLocalWorker();
    expect(worker.kind).toBe('local');
    expect(workerSystemStatus().remoteImplemented).toBe(false);
    await store.close();
  });

  it('persists artifacts', async () => {
    const { artifactStore } = await import('../../packages/mcp-server/src/store/artifact-store.js');
    const created = await artifactStore.insert({
      id: 'art_1',
      jobId: 'job_1',
      projectId: 'proj_1',
      kind: 'video',
      name: 'film.mp4',
      relativePath: 'render-output/jobs/job_1/film.mp4',
      mimeType: 'video/mp4',
      byteSize: 1234,
      createdAt: new Date().toISOString(),
    });
    expect(created.id).toBe('art_1');
    const listed = await artifactStore.list({ jobId: 'job_1' });
    expect(listed).toHaveLength(1);
  });
});
