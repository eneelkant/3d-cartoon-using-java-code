import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('P006 agent MCP workflows', () => {
  let workspace: string;
  let prev: string | undefined;
  let prevRoot: string | undefined;

  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-agent-'));
    prev = process.env.CARTOON_WORKSPACE;
    prevRoot = process.env.CARTOON_REPO_ROOT;
    process.env.CARTOON_WORKSPACE = workspace;
    process.env.CARTOON_REPO_ROOT = path.resolve(__dirname, '../..');
  });

  afterEach(async () => {
    const { jobStore } = await import('../../packages/mcp-server/src/store/job-store.js');
    const { workflowStore } = await import('../../packages/mcp-server/src/store/workflow-store.js');
    const { artifactStore } = await import('../../packages/mcp-server/src/store/artifact-store.js');
    await jobStore.close();
    await workflowStore.close();
    await artifactStore.close();
    if (prev === undefined) delete process.env.CARTOON_WORKSPACE;
    else process.env.CARTOON_WORKSPACE = prev;
    if (prevRoot === undefined) delete process.env.CARTOON_REPO_ROOT;
    else process.env.CARTOON_REPO_ROOT = prevRoot;
    await fs.rm(workspace, { recursive: true, force: true });
  });

  it('discovers capabilities and executes create_film_from_story through render submit', async () => {
    const h = await import('../../packages/mcp-server/src/tools/handlers.js');
    const caps = await h.cartoonAgentCapabilities();
    expect(caps.toolCount).toBeGreaterThanOrEqual(121);
    expect(caps.workflows.length).toBe(14);

    const { renderService } = await import('../../packages/mcp-server/src/jobs/render-service.js');
    renderService.pauseQueue();

    const { run } = await h.cartoonAgentWorkflowExecute({
      workflowId: 'create_film_from_story',
      inputs: {
        story: 'Ellie the elephant meets Max the monkey in a short jungle gag.',
        name: 'Agent Jungle',
        maxSeconds: 1,
      },
      idempotencyKey: 'agent-film-1',
    });
    expect(run.projectId).toBeTruthy();
    expect(run.renderJobId).toBeTruthy();
    expect(['waiting_job', 'completed', 'failed', 'running']).toContain(run.status);

    const again = await h.cartoonAgentWorkflowExecute({
      workflowId: 'create_film_from_story',
      inputs: { story: 'ignored' },
      idempotencyKey: 'agent-film-1',
    });
    expect(again.run.id).toBe(run.id);

    const status = await h.cartoonAgentWorkflowStatus({ runId: run.id });
    expect(status.run.id).toBe(run.id);

    const ctx = await h.cartoonAgentProjectContext({ projectId: run.projectId! });
    expect(ctx.context.sceneCount).toBeGreaterThan(0);

    await h.cartoonAgentWorkflowCancel({ runId: run.id });
    renderService.resumeQueue();
  }, 60_000);
});
