import { createId } from '@cartoon/project-core';
import type { AgentWorkflowId, AgentWorkflowRun, AgentWorkflowStep } from '@cartoon/shared-types';
import { logError, logInfo } from '../logging.js';
import { workflowStore } from '../store/workflow-store.js';
import * as h from '../tools/handlers.js';
import { getWorkflowDefinition } from './workflows.js';

function now() {
  return new Date().toISOString();
}

function requireString(inputs: Record<string, unknown>, key: string): string {
  const v = inputs[key];
  if (typeof v !== 'string' || !v.trim()) throw new Error(`Missing required input: ${key}`);
  return v;
}

async function markStep(
  run: AgentWorkflowRun,
  stepId: string,
  patch: Partial<AgentWorkflowStep>,
): Promise<void> {
  const step = run.steps.find((s) => s.id === stepId);
  if (!step) return;
  Object.assign(step, patch);
  await workflowStore.update(run);
}

export async function executeWorkflow(
  workflowId: AgentWorkflowId,
  inputs: Record<string, unknown> = {},
  options: { idempotencyKey?: string } = {},
): Promise<AgentWorkflowRun> {
  if (options.idempotencyKey) {
    const existing = await workflowStore.getByIdempotencyKey(options.idempotencyKey);
    if (existing) return existing;
  }

  const def = getWorkflowDefinition(workflowId);
  if (!def.executable) throw new Error(`Workflow ${workflowId} is documentation-only`);

  const run: AgentWorkflowRun = {
    id: createId('awf'),
    workflowId,
    projectId: typeof inputs.projectId === 'string' ? inputs.projectId : undefined,
    status: 'running',
    inputs,
    steps: def.stepTemplates.map((t) => ({
      id: t.id,
      tool: t.tool,
      description: t.description,
      status: 'pending',
    })),
    createdAt: now(),
    updatedAt: now(),
    idempotencyKey: options.idempotencyKey,
  };
  await workflowStore.insert(run);
  logInfo('agent_workflow_started', { runId: run.id, workflowId });

  try {
    switch (workflowId) {
      case 'create_film_from_story':
        await runCreateFilmFromStory(run, inputs);
        break;
      case 'create_character_from_description':
        await runCreateCharacter(run, inputs);
        break;
      case 'create_character_animation':
        await runAssignAnimation(run, inputs);
        break;
      case 'generate_storyboard':
        await runGenerateStoryboard(run, inputs);
        break;
      case 'edit_scene_camera':
        await runEditCamera(run, inputs);
        break;
      case 'write_dialogue':
        await runWriteDialogue(run, inputs);
        break;
      case 'assign_voices':
        await runAssignVoices(run, inputs);
        break;
      case 'generate_lipsync':
        await runLipsync(run, inputs);
        break;
      case 'add_sound_effects':
        await runAddSfx(run, inputs);
        break;
      case 'configure_background_music':
        await runMusic(run, inputs);
        break;
      case 'validate_continuity':
        await runValidateContinuity(run, inputs);
        break;
      case 'submit_render':
        await runSubmitRender(run, inputs);
        break;
      case 'diagnose_render_failure':
        await runDiagnose(run, inputs);
        break;
      case 'export_final_video':
        await runExport(run, inputs);
        break;
      default:
        throw new Error(`Unhandled workflow: ${workflowId}`);
    }

    if (run.status === 'running') {
      run.status = 'completed';
      run.completedAt = now();
    }
    await workflowStore.update(run);
    logInfo('agent_workflow_finished', { runId: run.id, status: run.status });
    return run;
  } catch (error) {
    run.status = 'failed';
    run.error = error instanceof Error ? error.message : String(error);
    run.completedAt = now();
    await workflowStore.update(run);
    logError('agent_workflow_failed', { runId: run.id, error: run.error });
    return run;
  }
}

export async function getWorkflowRun(runId: string): Promise<AgentWorkflowRun | undefined> {
  const run = await workflowStore.get(runId);
  if (!run) return undefined;
  if (run.status === 'waiting_job' && run.renderJobId) {
    try {
      const { job } = await h.cartoonRenderGet({ jobId: run.renderJobId });
      if (['completed', 'failed', 'cancelled'].includes(job.status)) {
        run.status = job.status === 'completed' ? 'completed' : 'failed';
        run.outputs = { ...(run.outputs ?? {}), job };
        if (job.status !== 'completed') run.error = job.error ?? `Render ${job.status}`;
        run.completedAt = now();
        await workflowStore.update(run);
      }
    } catch {
      /* keep waiting */
    }
  }
  return run;
}

export async function cancelWorkflow(runId: string): Promise<AgentWorkflowRun> {
  const run = await workflowStore.get(runId);
  if (!run) throw new Error('Workflow run not found');
  if (['completed', 'failed', 'cancelled'].includes(run.status)) return run;
  if (run.renderJobId) {
    try {
      await h.cartoonRenderCancel({ jobId: run.renderJobId });
    } catch {
      /* ignore */
    }
  }
  run.status = 'cancelled';
  run.completedAt = now();
  await workflowStore.update(run);
  return run;
}

async function runCreateFilmFromStory(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  const story = requireString(inputs, 'story');
  const name =
    typeof inputs.name === 'string' && inputs.name.trim()
      ? inputs.name
      : `Agent Film ${new Date().toISOString().slice(0, 10)}`;
  const durationSeconds =
    typeof inputs.durationSeconds === 'number' ? inputs.durationSeconds : undefined;

  await markStep(run, 'create', { status: 'running' });
  const created = await h.cartoonFilmCreate({
    title: name,
    prompt: story,
    targetDuration: durationSeconds,
  });
  const projectId = created.projectId;
  run.projectId = projectId;
  await markStep(run, 'create', {
    status: 'completed',
    resultSummary: { projectId },
  });

  await markStep(run, 'storyboard', { status: 'running' });
  // Film create already materializes a storyboard; refresh/attach via generate for the same project.
  const sb = await h.cartoonFilmGenerateStoryboard({ projectId, prompt: story, title: name });
  await markStep(run, 'storyboard', {
    status: 'completed',
    resultSummary: { sceneCount: sb.project?.scenes?.length },
  });

  await markStep(run, 'continuity', { status: 'running' });
  const continuity = await h.cartoonFilmValidateContinuity({ projectId });
  await markStep(run, 'continuity', {
    status: 'completed',
    resultSummary: { ok: continuity.continuity?.ok },
  });

  await markStep(run, 'render', { status: 'running' });
  const { job } = await h.cartoonRenderSubmit({
    projectId,
    profileId: 'preview',
    maxSeconds: typeof inputs.maxSeconds === 'number' ? inputs.maxSeconds : 2,
    idempotencyKey: run.idempotencyKey ? `${run.idempotencyKey}:render` : undefined,
  });
  run.renderJobId = job.id;
  run.outputs = { projectId, renderJobId: job.id, continuity };
  await markStep(run, 'render', {
    status: 'completed',
    resultSummary: { jobId: job.id, status: job.status },
  });
  run.status = ['completed', 'failed', 'cancelled'].includes(job.status)
    ? job.status === 'completed'
      ? 'completed'
      : 'failed'
    : 'waiting_job';
  if (run.status === 'completed' || run.status === 'failed') run.completedAt = now();
}

async function runCreateCharacter(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  await markStep(run, 'create', { status: 'running' });
  const description = requireString(inputs, 'description');
  const result = await h.cartoonCharacterCreate({
    prompt: description,
    name: typeof inputs.name === 'string' ? inputs.name : undefined,
  });
  run.outputs = { characterId: result.character.id };
  await markStep(run, 'create', {
    status: 'completed',
    resultSummary: run.outputs,
  });
}

async function runAssignAnimation(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  await markStep(run, 'assign', { status: 'running' });
  const characterId = requireString(inputs, 'characterId');
  const animationId = requireString(inputs, 'animationId');
  const result = await h.cartoonCharacterAssignAnimation({ characterId, animationId });
  run.outputs = { characterId, animationId, character: result.character };
  await markStep(run, 'assign', {
    status: 'completed',
    resultSummary: { characterId, animationId },
  });
}

async function runGenerateStoryboard(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  await markStep(run, 'generate', { status: 'running' });
  const prompt = requireString(inputs, 'prompt');
  const result = await h.cartoonGenerateStoryboard({
    prompt,
    title: typeof inputs.title === 'string' ? inputs.title : undefined,
    projectId: typeof inputs.projectId === 'string' ? inputs.projectId : undefined,
  });
  run.projectId = result.projectId;
  run.outputs = { projectId: result.projectId };
  await markStep(run, 'generate', {
    status: 'completed',
    resultSummary: { projectId: result.projectId },
  });
}

async function runEditCamera(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  await markStep(run, 'camera', { status: 'running' });
  const projectId = requireString(inputs, 'projectId');
  const sceneId = requireString(inputs, 'sceneId');
  const shotId = requireString(inputs, 'shotId');
  run.projectId = projectId;
  const result = await h.cartoonFilmSetCamera({
    projectId,
    sceneId,
    shotId,
    shotType: typeof inputs.shotType === 'string' ? inputs.shotType : undefined,
  });
  run.outputs = { projectId, sceneId, shotId };
  await markStep(run, 'camera', { status: 'completed', resultSummary: { ok: Boolean(result) } });
}

async function runWriteDialogue(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  await markStep(run, 'dialogue', { status: 'running' });
  const projectId = requireString(inputs, 'projectId');
  const text = requireString(inputs, 'text');
  const characterId = requireString(inputs, 'characterId');
  run.projectId = projectId;
  const result = await h.cartoonDialogueCreate({
    projectId,
    text,
    characterId,
    sceneId: typeof inputs.sceneId === 'string' ? inputs.sceneId : undefined,
  });
  run.outputs = { dialogueId: result.dialogue?.id };
  await markStep(run, 'dialogue', { status: 'completed', resultSummary: run.outputs });
}

async function runAssignVoices(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  await markStep(run, 'voice', { status: 'running' });
  const projectId = requireString(inputs, 'projectId');
  const dialogueId = requireString(inputs, 'dialogueId');
  const voiceProfileId = requireString(inputs, 'voiceProfileId');
  run.projectId = projectId;
  await h.cartoonDialogueAssignVoice({ projectId, dialogueId, voiceProfileId });
  run.outputs = { dialogueId, voiceProfileId };
  await markStep(run, 'voice', { status: 'completed', resultSummary: run.outputs });
}

async function runLipsync(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  await markStep(run, 'lipsync', { status: 'running' });
  const projectId = requireString(inputs, 'projectId');
  const dialogueId = requireString(inputs, 'dialogueId');
  run.projectId = projectId;
  const result = await h.cartoonDialogueGenerateLipsync({ projectId, dialogueId });
  run.outputs = { dialogueId, lipSync: result.lipSync ?? result.dialogue?.lipSync };
  await markStep(run, 'lipsync', { status: 'completed', resultSummary: { dialogueId } });
}

async function runAddSfx(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  await markStep(run, 'track', { status: 'running' });
  const projectId = requireString(inputs, 'projectId');
  run.projectId = projectId;
  const result = await h.cartoonAudioTrackCreate({
    projectId,
    kind: (typeof inputs.kind === 'string' ? inputs.kind : 'sfx') as never,
    name: typeof inputs.name === 'string' ? inputs.name : 'Agent SFX',
  });
  run.outputs = { trackId: result.track.id };
  await markStep(run, 'track', { status: 'completed', resultSummary: run.outputs });
}

async function runMusic(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  const projectId = requireString(inputs, 'projectId');
  run.projectId = projectId;
  await markStep(run, 'music', { status: 'running' });
  const result = await h.cartoonAudioTrackCreate({
    projectId,
    kind: 'music' as never,
    name: 'Agent Music',
  });
  await markStep(run, 'music', {
    status: 'completed',
    resultSummary: { trackId: result.track.id },
  });
  await markStep(run, 'mix', { status: 'running' });
  await h.cartoonConfigureAudio({ projectId, masterVolume: 1 });
  await markStep(run, 'mix', { status: 'completed' });
  run.outputs = { trackId: result.track.id };
}

async function runValidateContinuity(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  await markStep(run, 'validate', { status: 'running' });
  const projectId = requireString(inputs, 'projectId');
  run.projectId = projectId;
  const continuity = await h.cartoonFilmValidateContinuity({ projectId });
  run.outputs = { continuity };
  await markStep(run, 'validate', {
    status: 'completed',
    resultSummary: { ok: continuity.continuity.ok },
  });
}

async function runSubmitRender(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  await markStep(run, 'submit', { status: 'running' });
  const projectId = requireString(inputs, 'projectId');
  run.projectId = projectId;
  const profileId = (typeof inputs.profileId === 'string' ? inputs.profileId : 'preview') as
    'preview' | 'standard' | 'high' | 'ultra';
  const { job } = await h.cartoonRenderSubmit({
    projectId,
    profileId,
    maxSeconds: typeof inputs.maxSeconds === 'number' ? inputs.maxSeconds : 2,
    idempotencyKey: run.idempotencyKey,
  });
  run.renderJobId = job.id;
  run.outputs = { renderJobId: job.id };
  await markStep(run, 'submit', {
    status: 'completed',
    resultSummary: { jobId: job.id, status: job.status },
  });
  run.status = ['completed', 'failed', 'cancelled'].includes(job.status)
    ? job.status === 'completed'
      ? 'completed'
      : 'failed'
    : 'waiting_job';
  if (run.status !== 'waiting_job') run.completedAt = now();
}

async function runDiagnose(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  await markStep(run, 'get', { status: 'running' });
  const jobId = requireString(inputs, 'jobId');
  const { job } = await h.cartoonRenderGet({ jobId });
  await markStep(run, 'get', {
    status: 'completed',
    resultSummary: { status: job.status, errorClass: job.errorClass },
  });
  await markStep(run, 'system', { status: 'running' });
  const system = await h.cartoonRenderSystemStatus();
  await markStep(run, 'system', { status: 'completed' });
  const retryable = ['transient', 'timeout', 'browser', 'ffmpeg'].includes(
    String(job.errorClass ?? ''),
  );
  run.outputs = {
    job,
    diagnosis: {
      retryable,
      errorClass: job.errorClass,
      stage: job.stage,
      message: job.error,
    },
    system,
  };
  run.projectId = job.projectId;
}

async function runExport(run: AgentWorkflowRun, inputs: Record<string, unknown>) {
  await markStep(run, 'export', { status: 'running' });
  const projectId = requireString(inputs, 'projectId');
  run.projectId = projectId;
  const result = await h.cartoonExportVideo({
    projectId,
    preset: (typeof inputs.preset === 'string' ? inputs.preset : 'preview') as never,
    idempotencyKey: run.idempotencyKey,
  });
  const jobId = result.job?.id;
  run.renderJobId = jobId;
  run.outputs = { renderJobId: jobId };
  await markStep(run, 'export', {
    status: 'completed',
    resultSummary: { jobId },
  });
  run.status = 'waiting_job';
}
