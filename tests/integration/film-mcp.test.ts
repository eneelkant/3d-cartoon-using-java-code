import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('mcp film director tools', () => {
  let workspace: string;
  let prev: string | undefined;

  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-film-mcp-'));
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

  it('creates film, edits scene/shot, validates continuity', async () => {
    const h = await import('../../packages/mcp-server/src/tools/handlers.js');
    const created = await h.cartoonFilmCreate({
      prompt:
        'Create a 30-second funny jungle story with an elephant and a monkey who race and laugh.',
      title: 'MCP Jungle Film',
      genre: 'comedy',
      targetDuration: 30,
    });
    expect(created.projectId).toBeTruthy();
    expect(created.continuity.ok).toBe(true);
    expect(created.project.scenes.length).toBeGreaterThan(1);
    expect(created.project.scenes[0]?.shots.length).toBeGreaterThan(0);

    const sceneId = created.project.scenes[0]!.id;
    const updated = await h.cartoonFilmUpdateScene({
      projectId: created.projectId,
      sceneId,
      title: 'Opening Jungle',
      transitionOut: 'fade',
    });
    expect(updated.scene.title).toBe('Opening Jungle');
    expect(updated.scene.transitionOutEffect?.type).toBe('fade');

    const shot = await h.cartoonFilmAddShot({
      projectId: created.projectId,
      sceneId,
      name: 'Hero close-up',
      shotType: 'close',
      movement: 'dollyIn',
    });
    expect(shot.shot.shotType).toBe('close');

    const preview = await h.cartoonFilmPreview({ projectId: created.projectId });
    expect(preview.duration).toBeGreaterThan(0);

    const continuity = await h.cartoonFilmValidateContinuity({ projectId: created.projectId });
    expect(continuity.continuity.ok).toBe(true);
  });
});
