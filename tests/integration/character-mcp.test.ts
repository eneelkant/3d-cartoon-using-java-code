import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('mcp character library tools', () => {
  let workspace: string;
  let prev: string | undefined;

  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-char-mcp-'));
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

  it('creates, customizes, assigns animation, and adds to scene', async () => {
    const h = await import('../../packages/mcp-server/src/tools/handlers.js');
    const created = await h.cartoonCharacterCreate({
      prompt: 'friendly grey elephant with large ears',
      name: 'Ellie',
    });
    expect(created.character.kind).toBe('elephant');

    const customized = await h.cartoonCharacterCustomize({
      characterId: created.character.id,
      eyeColor: '#5c3317',
      proportions: { earSize: 1.5 },
    });
    expect(customized.character.appearance.eyeColor).toBe('#5c3317');

    const assigned = await h.cartoonCharacterAssignAnimation({
      characterId: created.character.id,
      animationId: 'walk',
    });
    expect(assigned.character.defaultAction).toBe('walk');

    const project = await h.cartoonCreateProject({ name: 'Char Film' });
    const scene = await h.cartoonCreateScene({
      projectId: project.projectId,
      title: 'Scene 1',
    });
    const scene2 = await h.cartoonCreateScene({
      projectId: project.projectId,
      title: 'Scene 2',
    });
    const a = await h.cartoonCharacterAddToScene({
      projectId: project.projectId,
      sceneId: scene.scene.id,
      characterId: created.character.id,
    });
    const b = await h.cartoonCharacterAddToScene({
      projectId: project.projectId,
      sceneId: scene2.scene.id,
      characterId: created.character.id,
    });
    expect(a.libraryCharacterId).toBe(created.character.id);
    expect(b.libraryCharacterId).toBe(created.character.id);

    const exported = await h.cartoonCharacterExport({
      characterId: created.character.id,
      format: 'json',
    });
    expect(exported.path.includes('exports')).toBe(true);
  });
});
