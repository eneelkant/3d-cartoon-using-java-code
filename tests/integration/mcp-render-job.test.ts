import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

/**
 * End-to-end render via MCP render service.
 * Requires built renderer + Playwright Chromium + ffmpeg/ffprobe.
 */
describe('mcp render job execution', () => {
  let workspace: string;
  let prevWs: string | undefined;
  let prevRoot: string | undefined;

  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-mcp-rj-'));
    prevWs = process.env.CARTOON_WORKSPACE;
    prevRoot = process.env.CARTOON_REPO_ROOT;
    process.env.CARTOON_WORKSPACE = workspace;
    process.env.CARTOON_REPO_ROOT = path.resolve(__dirname, '../..');
  });

  afterEach(async () => {
    const { jobStore } = await import('../../packages/mcp-server/src/store/job-store.js');
    await jobStore.close();
    if (prevWs === undefined) delete process.env.CARTOON_WORKSPACE;
    else process.env.CARTOON_WORKSPACE = prevWs;
    if (prevRoot === undefined) delete process.env.CARTOON_REPO_ROOT;
    else process.env.CARTOON_REPO_ROOT = prevRoot;
    await fs.rm(workspace, { recursive: true, force: true });
  });

  it(
    'queues, renders, validates mp4',
    async () => {
      const rendererCli = path.resolve(__dirname, '../../apps/renderer/dist/cli.js');
      await fs.access(rendererCli);

      const h = await import('../../packages/mcp-server/src/tools/handlers.js');
      const generated = await h.cartoonGenerateStoryboard({
        prompt: 'Short elephant monkey bridge gag',
        title: 'Smoke',
      });
      const { job } = await h.cartoonCreateRenderJob({
        projectId: generated.projectId,
        preset: 'preview',
        format: 'mp4',
        maxSeconds: 1,
        idempotencyKey: `smoke-${Date.now()}`,
      });

      let latest = job;
      for (let i = 0; i < 180; i++) {
        await new Promise((r) => setTimeout(r, 1000));
        latest = (await h.cartoonGetRenderJob({ jobId: job.id })).job;
        if (['completed', 'failed', 'cancelled'].includes(latest.status)) break;
      }

      expect(latest.status).toBe('completed');
      expect(latest.outputPath).toBeTruthy();
      expect(latest.outputMeta?.width).toBeGreaterThan(0);
      expect(latest.outputMeta?.height).toBeGreaterThan(0);
      expect((latest.outputMeta?.sizeBytes ?? 0) > 1000).toBe(true);
    },
    240_000,
  );
});

