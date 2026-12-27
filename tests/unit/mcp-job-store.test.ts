import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { RenderJob } from '../../packages/mcp-server/src/jobs/types.js';

describe('mcp job store', () => {
  let workspace: string;
  let prev: string | undefined;

  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-mcp-jobs-'));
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

  it('persists and recovers jobs', async () => {
    const { JobStore } = await import('../../packages/mcp-server/src/store/job-store.js');
    const store = new JobStore();
    const job: RenderJob = {
      id: 'job_test1',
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
      idempotencyKey: 'idem-1',
    };
    await store.insert(job);
    const loaded = await store.get('job_test1');
    expect(loaded?.projectId).toBe('proj_1');
    const again = await store.insert({ ...job, id: 'job_test2' });
    expect(again.id).toBe('job_test1');
    await store.close();
  });

  it('updates status machine fields', async () => {
    const { JobStore } = await import('../../packages/mcp-server/src/store/job-store.js');
    const store = new JobStore();
    const job: RenderJob = {
      id: 'job_test3',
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
    };
    await store.insert(job);
    job.status = 'rendering';
    job.stage = 'rendering';
    job.progress = 0.5;
    await store.update(job);
    const loaded = await store.get('job_test3');
    expect(loaded?.status).toBe('rendering');
    expect(loaded?.progress).toBe(0.5);
    await store.close();
  });
});
