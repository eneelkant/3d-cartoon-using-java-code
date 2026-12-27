import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('mcp tool handlers', () => {
  let workspace: string;
  let prev: string | undefined;

  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-mcp-h-'));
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

  it('creates, lists, updates, duplicates, exports, deletes projects', async () => {
    const h = await import('../../packages/mcp-server/src/tools/handlers.js');
    const created = await h.cartoonCreateProject({
      name: 'Demo',
      prompt: 'elephant monkey',
      idempotencyKey: 'create-1',
    });
    const again = await h.cartoonCreateProject({
      name: 'Demo',
      idempotencyKey: 'create-1',
    });
    expect(again.projectId).toBe(created.projectId);

    const listed = await h.cartoonListProjects();
    expect(listed.projects.some((p) => p.id === created.projectId)).toBe(true);

    await h.cartoonUpdateProject({ projectId: created.projectId, name: 'Demo 2' });
    const got = await h.cartoonGetProject({ projectId: created.projectId });
    expect(got.project.metadata.name).toBe('Demo 2');

    const dup = await h.cartoonDuplicateProject({ projectId: created.projectId });
    expect(dup.project.metadata.id).not.toBe(created.projectId);

    const exported = await h.cartoonExportProject({ projectId: created.projectId });
    expect(exported.path.includes('exports')).toBe(true);

    const scene = await h.cartoonCreateScene({
      projectId: created.projectId,
      title: 'Bridge',
      environment: 'jungle',
    });
    const character = await h.cartoonAddCharacter({
      projectId: created.projectId,
      sceneId: scene.scene.id,
      kind: 'elephant',
      name: 'Ellie',
    });
    await h.cartoonSetCharacterAction({
      projectId: created.projectId,
      sceneId: scene.scene.id,
      characterId: character.character.id,
      action: 'walk',
    });
    await h.cartoonPreviewScene({
      projectId: created.projectId,
      sceneId: scene.scene.id,
    });

    await h.cartoonDeleteProject({ projectId: created.projectId });
    await expect(h.cartoonGetProject({ projectId: created.projectId })).rejects.toThrow();
  });

  it('generates storyboard and validates', async () => {
    const h = await import('../../packages/mcp-server/src/tools/handlers.js');
    const result = await h.cartoonGenerateStoryboard({
      prompt: 'Funny elephant and monkey jungle bridge comedy',
      title: 'Bridge',
    });
    expect(result.projectId).toBeTruthy();
    const validated = await h.cartoonValidateStoryboard({ projectId: result.projectId });
    expect(validated.storyboard).toBeTruthy();
  });
});
