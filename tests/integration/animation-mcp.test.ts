import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('P008 animation MCP tools', () => {
  let workspace: string;

  beforeEach(() => {
    workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'cartoon-anim-'));
    process.env.CARTOON_WORKSPACE = workspace;
    process.env.CARTOON_REPO_ROOT = process.cwd();
  });

  afterEach(async () => {
    const { jobStore } = await import('../../packages/mcp-server/src/store/job-store.js');
    await jobStore.close();
    fs.rmSync(workspace, { recursive: true, force: true });
    delete process.env.CARTOON_WORKSPACE;
  });

  it('upserts layers, IK, retarget, acting cue, and previews', async () => {
    const h = await import('../../packages/mcp-server/src/tools/handlers.js');
    const character = await h.cartoonCharacterCreate({
      prompt: 'playful brown monkey',
      name: 'Momo',
    });
    const project = await h.cartoonCreateProject({ name: 'Anim Intel' });
    const scene = await h.cartoonCreateScene({
      projectId: project.projectId,
      title: 'Act 1',
    });
    const placed = await h.cartoonCharacterAddToScene({
      projectId: project.projectId,
      sceneId: scene.scene.id,
      characterId: character.character.id,
    });
    const projectId = project.projectId as string;
    const characterId = placed.character.id as string;

    const layer = await h.cartoonAnimationUpsertLayer({
      projectId,
      layer: {
        name: 'Happy face',
        kind: 'facial',
        characterId,
        expression: 'happy',
        start: 0,
        duration: 2,
      },
    });
    expect(layer.layer.expression).toBe('happy');

    const ik = await h.cartoonAnimationSetIkTarget({
      projectId,
      target: {
        characterId,
        chain: 'rightArm',
        target: { x: 1, y: 1.2, z: 0.2 },
      },
    });
    expect(ik.ikTarget.chain).toBe('rightArm');

    const retarget = await h.cartoonAnimationRetargetClip({
      projectId,
      sourceKind: 'human',
      targetKind: 'monkey',
    });
    expect(retarget.retargetMap.targetKind).toBe('monkey');

    const cue = await h.cartoonAnimationAddActingCue({
      projectId,
      cue: {
        characterId,
        kind: 'gesture',
        time: 0.5,
        intensity: 0.9,
        expression: 'surprised',
      },
    });
    expect(cue.actingCue.kind).toBe('gesture');

    const listed = await h.cartoonAnimationListLayers({ projectId, characterId });
    expect(listed.layers.length).toBe(1);
    expect(listed.ikTargets.length).toBe(1);
    expect(listed.actingCues.length).toBe(1);
    expect(listed.retargetMaps.length).toBe(1);

    const preview = await h.cartoonAnimationPreview({
      projectId,
      characterId,
      time: 0.6,
    });
    expect(preview.summary.expression).toBe('surprised');
    expect(preview.note).toMatch(/JSON preview/i);
  });
});
