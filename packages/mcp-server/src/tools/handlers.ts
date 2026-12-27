import { runProductionPipeline, runQualityChecks } from '@cartoon/agent-orchestrator';
import {
  DEFAULT_VOICE_PROFILES,
  EspeakTtsProvider,
  audioRelativePath,
  dialogueToSubtitles,
  estimateSpeechDuration,
  exportSrt,
  exportVtt,
  generateApproximateLipSync,
  mixProjectAudioToWav,
  validateAudioUpload,
} from '@cartoon/audio-engine/node';
import { createId, nowIso } from '@cartoon/project-core';
import { listProductionProfiles, validateProductionProfile } from '@cartoon/rendering-engine';
import { artifactStore } from '../store/artifact-store.js';
import { workerSystemStatus } from '../jobs/workers.js';
import {
  CHARACTER_PRESETS,
  createCharacter,
  DEFAULT_APPEARANCES,
  definitionToInstance,
  exportRigToGlb,
  getAnimationClip,
  listAnimationClips,
} from '@cartoon/character-engine';
import {
  ActionSchema,
  CameraMovementSchema,
  CameraShotTypeSchema,
  CharacterKindSchema,
  EasingSchema,
  EnvironmentKindSchema,
  ExpressionSchema,
  FilmGenreSchema,
  FilmShotSchema,
  StoryboardDocumentSchema,
  StylePresetIdSchema,
  TransitionSchema,
  type CharacterAppearance,
  type DialogueClip,
  type DialogueEmotion,
  type ProjectDocument,
  type VoiceProfile,
} from '@cartoon/shared-types';
import { DeterministicFilmDirector, validateFilmContinuity } from '@cartoon/storyboard-engine';
import { syncTimelineDuration, totalFilmDuration } from '@cartoon/timeline-engine';
import { LIMITS } from '../limits.js';
import { renderService } from '../jobs/render-service.js';
import { characterLibraryStore } from '../store/character-library-store.js';
import { projectRepo } from '../store/project-repo.js';
import { ensureDir, resolveWorkspacePath } from '../workspace.js';
import fs from 'node:fs/promises';
import path from 'node:path';

export async function cartoonCreateProject(args: {
  name: string;
  prompt?: string;
  style?: string;
  idempotencyKey?: string;
}) {
  const style = args.style ? StylePresetIdSchema.parse(args.style) : undefined;
  const project = await projectRepo.create({
    name: args.name,
    prompt: args.prompt,
    style,
    idempotencyKey: args.idempotencyKey,
  });
  return { projectId: project.metadata.id, project };
}

export async function cartoonListProjects() {
  const projects = await projectRepo.list();
  return {
    projects: projects.map((p) => ({
      id: p.metadata.id,
      name: p.metadata.name,
      updatedAt: p.metadata.updatedAt,
      sceneCount: p.scenes.length,
      duration: p.timeline.duration,
    })),
  };
}

export async function cartoonGetProject(args: { projectId: string }) {
  return { project: await projectRepo.require(args.projectId) };
}

export async function cartoonUpdateProject(args: {
  projectId: string;
  name?: string;
  prompt?: string;
  style?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  if (args.name) project.metadata.name = args.name;
  if (args.prompt !== undefined) project.prompt = args.prompt;
  if (args.style) project.style = StylePresetIdSchema.parse(args.style);
  return { project: await projectRepo.save(project) };
}

export async function cartoonDuplicateProject(args: { projectId: string; name?: string }) {
  return { project: await projectRepo.duplicate(args.projectId, args.name) };
}

export async function cartoonDeleteProject(args: { projectId: string }) {
  return { deleted: await projectRepo.delete(args.projectId) };
}

export async function cartoonExportProject(args: { projectId: string; filename?: string }) {
  const filename = args.filename ?? `${args.projectId}.json`;
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    throw new Error('Invalid filename');
  }
  return projectRepo.exportArchive(args.projectId, filename);
}

export async function cartoonImportProject(args: { archive: unknown }) {
  return { project: await projectRepo.importArchive(args.archive) };
}

export async function cartoonGenerateStoryboard(args: {
  prompt: string;
  title?: string;
  style?: string;
  projectId?: string;
}) {
  const style = args.style ? StylePresetIdSchema.parse(args.style) : undefined;
  const result = await runProductionPipeline({
    prompt: args.prompt,
    title: args.title,
    style,
  });
  if (args.projectId) {
    const existing = await projectRepo.require(args.projectId);
    existing.storyboard = result.project.storyboard;
    existing.scenes = result.project.scenes;
    existing.characterProfiles = result.project.characterProfiles;
    existing.timeline = result.project.timeline;
    existing.audio = result.project.audio;
    existing.prompt = args.prompt;
    if (style) existing.style = style;
    await projectRepo.save(existing);
    return {
      projectId: existing.metadata.id,
      storyboard: existing.storyboard,
      qc: result.qc,
      iterations: result.iterations,
    };
  }
  await projectRepo.save(result.project);
  return {
    projectId: result.project.metadata.id,
    storyboard: result.project.storyboard,
    qc: result.qc,
    iterations: result.iterations,
  };
}

export async function cartoonGetStoryboard(args: { projectId: string }) {
  const project = await projectRepo.require(args.projectId);
  return { storyboard: project.storyboard ?? null };
}

export async function cartoonUpdateStoryboard(args: { projectId: string; storyboard: unknown }) {
  const project = await projectRepo.require(args.projectId);
  project.storyboard = StoryboardDocumentSchema.parse(args.storyboard);
  return { storyboard: (await projectRepo.save(project)).storyboard };
}

export async function cartoonValidateStoryboard(args: { projectId: string }) {
  const project = await projectRepo.require(args.projectId);
  if (!project.storyboard) throw new Error('No storyboard on project');
  const parsed = StoryboardDocumentSchema.parse(project.storyboard);
  const qc = runQualityChecks(project);
  return { valid: qc.passed, storyboard: parsed, qc };
}

export async function cartoonCreateScene(args: {
  projectId: string;
  title: string;
  duration?: number;
  environment?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  const environment = EnvironmentKindSchema.parse(args.environment ?? 'jungle');
  const scene: ProjectDocument['scenes'][number] = {
    id: createId('scene'),
    title: args.title,
    description: '',
    duration: args.duration ?? 4,
    environment,
    backgroundColor: '#87ceeb',
    timeOfDay: 'day',
    weather: 'clear',
    characters: [],
    props: [],
    camera: {
      type: 'perspective',
      position: { x: 8, y: 6, z: 12 },
      lookAt: { x: 0, y: 1, z: 0 },
      fov: 45,
      near: 0.1,
      far: 500,
      keyframes: [],
    },
    shots: [],
    lighting: {
      ambient: { color: '#88aacc', intensity: 0.5 },
      lights: [],
      shadows: true,
    },
    transitionIn: 'cut',
    transitionOut: 'cut',
    audioTrackIds: [],
    subtitleIds: [],
  };
  project.scenes.push(scene);
  project.timeline.duration = project.scenes.reduce((s, sc) => s + sc.duration, 0);
  await projectRepo.save(project);
  return { scene };
}

export async function cartoonUpdateScene(args: {
  projectId: string;
  sceneId: string;
  title?: string;
  duration?: number;
  environment?: string;
  backgroundColor?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  if (args.title) scene.title = args.title;
  if (args.duration) scene.duration = args.duration;
  if (args.environment) scene.environment = EnvironmentKindSchema.parse(args.environment);
  if (args.backgroundColor) scene.backgroundColor = args.backgroundColor;
  project.timeline.duration = project.scenes.reduce((s, sc) => s + sc.duration, 0);
  await projectRepo.save(project);
  return { scene };
}

export async function cartoonDeleteScene(args: { projectId: string; sceneId: string }) {
  const project = await projectRepo.require(args.projectId);
  project.scenes = project.scenes.filter((s) => s.id !== args.sceneId);
  project.timeline.duration = project.scenes.reduce((s, sc) => s + sc.duration, 0);
  await projectRepo.save(project);
  return { ok: true, sceneCount: project.scenes.length };
}

export async function cartoonDuplicateScene(args: { projectId: string; sceneId: string }) {
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  const copy = structuredClone(scene);
  copy.id = createId('scene');
  copy.title = `${scene.title} Copy`;
  project.scenes.push(copy);
  project.timeline.duration = project.scenes.reduce((s, sc) => s + sc.duration, 0);
  await projectRepo.save(project);
  return { scene: copy };
}

export async function cartoonReorderScenes(args: { projectId: string; sceneIds: string[] }) {
  const project = await projectRepo.require(args.projectId);
  const map = new Map(project.scenes.map((s) => [s.id, s]));
  const next = args.sceneIds.map((id) => {
    const scene = map.get(id);
    if (!scene) throw new Error(`Unknown scene: ${id}`);
    return scene;
  });
  if (next.length !== project.scenes.length) throw new Error('sceneIds must include all scenes');
  project.scenes = next;
  await projectRepo.save(project);
  return { sceneIds: project.scenes.map((s) => s.id) };
}

export async function cartoonPreviewScene(args: { projectId: string; sceneId: string }) {
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  const qc = runQualityChecks({ ...project, scenes: [scene] });
  return {
    sceneId: scene.id,
    title: scene.title,
    duration: scene.duration,
    characterCount: scene.characters.length,
    environment: scene.environment,
    qc,
  };
}

export async function cartoonListCharacters(args: { projectId?: string; sceneId?: string }) {
  if (!args.projectId) {
    return { library: Object.keys(DEFAULT_APPEARANCES) };
  }
  const project = await projectRepo.require(args.projectId);
  const scenes = args.sceneId
    ? project.scenes.filter((s) => s.id === args.sceneId)
    : project.scenes;
  return {
    profiles: project.characterProfiles,
    instances: scenes.flatMap((s) => s.characters.map((c) => ({ ...c, sceneId: s.id }))),
  };
}

export async function cartoonAddCharacter(args: {
  projectId: string;
  sceneId: string;
  kind: string;
  name: string;
}) {
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  const kind = CharacterKindSchema.parse(args.kind);
  const character = {
    id: createId('char'),
    kind,
    name: args.name,
    appearance: DEFAULT_APPEARANCES[kind],
    position: { x: scene.characters.length * 1.5 - 2, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    expression: 'neutral' as const,
    action: 'idle' as const,
    actionStart: 0,
    actionDuration: scene.duration,
  };
  scene.characters.push(character);
  await projectRepo.save(project);
  return { character };
}

async function mutateCharacter(
  projectId: string,
  sceneId: string,
  characterId: string,
  mutate: (c: ProjectDocument['scenes'][number]['characters'][number]) => void,
) {
  const project = await projectRepo.require(projectId);
  const scene = project.scenes.find((s) => s.id === sceneId);
  const character = scene?.characters.find((c) => c.id === characterId);
  if (!character) throw new Error('Character not found');
  mutate(character);
  await projectRepo.save(project);
  return { character };
}

export async function cartoonUpdateCharacter(args: {
  projectId: string;
  sceneId: string;
  characterId: string;
  name?: string;
  action?: string;
  expression?: string;
}) {
  return mutateCharacter(args.projectId, args.sceneId, args.characterId, (c) => {
    if (args.name) c.name = args.name;
    if (args.action) c.action = ActionSchema.parse(args.action);
    if (args.expression) c.expression = ExpressionSchema.parse(args.expression);
  });
}

export async function cartoonRemoveCharacter(args: {
  projectId: string;
  sceneId: string;
  characterId: string;
}) {
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  scene.characters = scene.characters.filter((c) => c.id !== args.characterId);
  await projectRepo.save(project);
  return { ok: true };
}

export async function cartoonConfigureCharacter(args: {
  projectId: string;
  sceneId: string;
  characterId: string;
  position?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number };
  scale?: number;
}) {
  return mutateCharacter(args.projectId, args.sceneId, args.characterId, (c) => {
    if (args.position) c.position = args.position;
    if (args.rotation) c.rotation = args.rotation;
    if (args.scale) c.appearance.scale = args.scale;
  });
}

export async function cartoonSetCharacterExpression(args: {
  projectId: string;
  sceneId: string;
  characterId: string;
  expression: string;
}) {
  return mutateCharacter(args.projectId, args.sceneId, args.characterId, (c) => {
    c.expression = ExpressionSchema.parse(args.expression);
  });
}

export async function cartoonSetCharacterAction(args: {
  projectId: string;
  sceneId: string;
  characterId: string;
  action: string;
  actionStart?: number;
  actionDuration?: number;
}) {
  return mutateCharacter(args.projectId, args.sceneId, args.characterId, (c) => {
    c.action = ActionSchema.parse(args.action);
    if (args.actionStart !== undefined) c.actionStart = args.actionStart;
    if (args.actionDuration !== undefined) c.actionDuration = args.actionDuration;
  });
}

export async function cartoonAddAnimation(args: {
  projectId: string;
  targetId: string;
  name: string;
  kind?: 'character' | 'camera' | 'prop' | 'audio' | 'subtitle' | 'light';
}) {
  const project = await projectRepo.require(args.projectId);
  const track = {
    id: createId('track'),
    name: args.name,
    kind: args.kind ?? ('character' as const),
    targetId: args.targetId,
    keyframes: [],
    muted: false,
    locked: false,
  };
  project.timeline.tracks.push(track);
  await projectRepo.save(project);
  return { track };
}

export async function cartoonUpdateAnimation(args: {
  projectId: string;
  trackId: string;
  muted?: boolean;
  locked?: boolean;
  name?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  const track = project.timeline.tracks.find((t) => t.id === args.trackId);
  if (!track) throw new Error('Track not found');
  if (args.muted !== undefined) track.muted = args.muted;
  if (args.locked !== undefined) track.locked = args.locked;
  if (args.name) track.name = args.name;
  await projectRepo.save(project);
  return { track };
}

export async function cartoonConfigureKeyframes(args: {
  projectId: string;
  trackId: string;
  keyframes: Array<{
    time: number;
    property: 'position' | 'rotation' | 'scale' | 'opacity' | 'fov' | 'intensity' | 'custom';
    value: number | string | { x: number; y: number; z: number };
    easing?: string;
  }>;
}) {
  const project = await projectRepo.require(args.projectId);
  const track = project.timeline.tracks.find((t) => t.id === args.trackId);
  if (!track) throw new Error('Track not found');
  track.keyframes = args.keyframes.map((kf) => ({
    id: createId('kf'),
    time: kf.time,
    property: kf.property,
    value: kf.value,
    easing: kf.easing ? EasingSchema.parse(kf.easing) : 'easeInOut',
  }));
  await projectRepo.save(project);
  return { track };
}

export async function cartoonConfigureCamera(args: {
  projectId: string;
  sceneId: string;
  fov?: number;
  position?: { x: number; y: number; z: number };
  lookAt?: { x: number; y: number; z: number };
}) {
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  if (args.fov) scene.camera.fov = args.fov;
  if (args.position) scene.camera.position = args.position;
  if (args.lookAt) scene.camera.lookAt = args.lookAt;
  await projectRepo.save(project);
  return { camera: scene.camera };
}

export async function cartoonConfigureLighting(args: {
  projectId: string;
  sceneId: string;
  ambientIntensity?: number;
  ambientColor?: string;
  shadows?: boolean;
}) {
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  if (args.ambientIntensity !== undefined) scene.lighting.ambient.intensity = args.ambientIntensity;
  if (args.ambientColor) scene.lighting.ambient.color = args.ambientColor;
  if (args.shadows !== undefined) scene.lighting.shadows = args.shadows;
  await projectRepo.save(project);
  return { lighting: scene.lighting };
}

export async function cartoonConfigureEnvironment(args: {
  projectId: string;
  sceneId: string;
  environment: string;
  backgroundColor?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  scene.environment = EnvironmentKindSchema.parse(args.environment);
  if (args.backgroundColor) scene.backgroundColor = args.backgroundColor;
  await projectRepo.save(project);
  return { scene };
}

export async function cartoonCreateRenderJob(args: {
  projectId: string;
  sceneId?: string;
  shotId?: string;
  preset?: 'preview' | 'standard' | 'fullHd' | 'ultraHd' | 'high';
  profileId?: 'preview' | 'standard' | 'high' | 'ultra';
  format?: 'mp4' | 'webm' | 'pngSequence';
  includeAudio?: boolean;
  burnSubtitles?: boolean;
  priority?: 'low' | 'normal' | 'high' | 'urgent';
  maxSeconds?: number;
  idempotencyKey?: string;
}) {
  const job = await renderService.createJob({
    ...args,
    maxSeconds: Math.min(args.maxSeconds ?? LIMITS.maxRenderSeconds, LIMITS.maxRenderSeconds),
  });
  return { job };
}

export async function cartoonGetRenderJob(args: { jobId: string }) {
  const job = await renderService.getJob(args.jobId);
  if (!job) throw new Error('Job not found');
  return { job };
}

export async function cartoonListRenderJobs(args: {
  limit?: number;
  projectId?: string;
  status?: string;
}) {
  return {
    jobs: await renderService.listJobs(args.limit ?? 50, {
      projectId: args.projectId,
      status: args.status as import('../jobs/types.js').RenderJobStatus | undefined,
    }),
  };
}

export async function cartoonCancelRenderJob(args: { jobId: string }) {
  return { job: await renderService.cancelJob(args.jobId) };
}

export async function cartoonRenderScene(args: {
  projectId: string;
  sceneId: string;
  preset?: 'preview' | 'standard' | 'fullHd' | 'ultraHd' | 'high';
  profileId?: 'preview' | 'standard' | 'high' | 'ultra';
  idempotencyKey?: string;
}) {
  const job = await renderService.createJob({
    projectId: args.projectId,
    sceneId: args.sceneId,
    preset: args.preset ?? 'preview',
    profileId: args.profileId ?? 'preview',
    format: 'mp4',
    maxSeconds: LIMITS.maxRenderSeconds,
    idempotencyKey: args.idempotencyKey,
  });
  return { job };
}

export async function cartoonRenderFilm(args: {
  projectId: string;
  preset?: 'preview' | 'standard' | 'fullHd' | 'ultraHd' | 'high';
  profileId?: 'preview' | 'standard' | 'high' | 'ultra';
  format?: 'mp4' | 'webm' | 'pngSequence';
  maxSeconds?: number;
  idempotencyKey?: string;
  includeAudio?: boolean;
}) {
  const job = await renderService.createJob({
    projectId: args.projectId,
    preset: args.preset ?? 'preview',
    profileId: args.profileId ?? 'preview',
    format: args.format ?? 'mp4',
    maxSeconds: args.maxSeconds,
    idempotencyKey: args.idempotencyKey,
    includeAudio: args.includeAudio,
  });
  return { job };
}

export async function cartoonInspectRender(args: { jobId?: string; outputDir?: string }) {
  if (args.jobId) {
    const job = await renderService.getJob(args.jobId);
    if (!job) throw new Error('Job not found');
    return { job };
  }
  if (!args.outputDir) throw new Error('Provide jobId or outputDir');
  const dir = resolveWorkspacePath(args.outputDir);
  const entries = await fs.readdir(dir).catch(() => []);
  return {
    frameCount: entries.filter((e) => e.endsWith('.png')).length,
    videos: entries.filter((e) => e.endsWith('.mp4') || e.endsWith('.webm')),
  };
}

export async function cartoonAddAudioTrack(args: {
  projectId: string;
  name: string;
  kind: 'music' | 'sfx' | 'voice' | 'ambiance';
  start?: number;
  duration: number;
  proceduralType?:
    | 'beep'
    | 'whoosh'
    | 'splash'
    | 'laugh'
    | 'thud'
    | 'birds'
    | 'water'
    | 'wind'
    | 'rain'
    | 'footsteps'
    | 'applause'
    | 'impact'
    | 'door'
    | 'bounce';
  sceneId?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  const clip = {
    id: createId('audio'),
    name: args.name,
    kind: args.kind,
    procedural: args.proceduralType
      ? { type: args.proceduralType, duration: args.duration }
      : undefined,
    start: args.start ?? 0,
    duration: args.duration,
    volume: 1,
    fadeIn: 0,
    fadeOut: 0,
    loop: false,
    muted: false,
    sceneId: args.sceneId,
  };
  project.audio.clips.push(clip);
  await projectRepo.save(project);
  return { clip };
}

export async function cartoonUpdateAudioTrack(args: {
  projectId: string;
  clipId: string;
  volume?: number;
  start?: number;
  duration?: number;
}) {
  const project = await projectRepo.require(args.projectId);
  const clip = project.audio.clips.find((c) => c.id === args.clipId);
  if (!clip) throw new Error('Audio clip not found');
  if (args.volume !== undefined) clip.volume = args.volume;
  if (args.start !== undefined) clip.start = args.start;
  if (args.duration !== undefined) clip.duration = args.duration;
  await projectRepo.save(project);
  return { clip };
}

export async function cartoonAddSubtitles(args: {
  projectId: string;
  text: string;
  start: number;
  end: number;
  sceneId?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  const cue = {
    id: createId('sub'),
    text: args.text,
    start: args.start,
    end: args.end,
    sceneId: args.sceneId,
    language: 'en',
  };
  project.audio.subtitles.push(cue);
  await projectRepo.save(project);
  return { cue };
}

export async function cartoonConfigureAudio(args: { projectId: string; masterVolume?: number }) {
  const project = await projectRepo.require(args.projectId);
  if (args.masterVolume !== undefined) project.audio.masterVolume = args.masterVolume;
  await projectRepo.save(project);
  return { audio: project.audio };
}

export async function cartoonExportVideo(args: {
  projectId: string;
  preset?: 'preview' | 'standard' | 'fullHd' | 'ultraHd' | 'high';
  idempotencyKey?: string;
}) {
  return cartoonRenderFilm({
    projectId: args.projectId,
    preset: args.preset ?? 'preview',
    format: 'mp4',
    idempotencyKey: args.idempotencyKey,
  });
}

export async function cartoonExportFrames(args: {
  projectId: string;
  preset?: 'preview' | 'standard' | 'fullHd' | 'ultraHd' | 'high';
  maxSeconds?: number;
}) {
  return cartoonRenderFilm({
    projectId: args.projectId,
    preset: args.preset ?? 'preview',
    format: 'pngSequence',
    maxSeconds: args.maxSeconds,
  });
}

export async function cartoonExportAssets(args: { projectId: string }) {
  await ensureDir(resolveWorkspacePath('exports'));
  const result = await projectRepo.exportArchive(args.projectId, `${args.projectId}-assets.json`);
  return result;
}

export async function cartoonCharacterCreate(args: {
  name?: string;
  kind?: string;
  presetId?: string;
  prompt?: string;
  description?: string;
}) {
  if (args.prompt) {
    return { character: await characterLibraryStore.createFromPrompt(args.prompt, args.name) };
  }
  if (args.presetId) {
    return { character: await characterLibraryStore.createFromPreset(args.presetId, args.name) };
  }
  if (!args.kind || !args.name) throw new Error('Provide kind+name, presetId, or prompt');
  return {
    character: await characterLibraryStore.create({
      name: args.name,
      kind: CharacterKindSchema.parse(args.kind),
      description: args.description,
    }),
  };
}

export async function cartoonCharacterList(args: { query?: string; kind?: string; tag?: string }) {
  return {
    characters: await characterLibraryStore.list({
      query: args.query,
      kind: args.kind ? CharacterKindSchema.parse(args.kind) : undefined,
      tag: args.tag,
    }),
    presets: CHARACTER_PRESETS.map((p) => ({ id: p.id, name: p.name, kind: p.kind })),
  };
}

export async function cartoonCharacterGet(args: { characterId: string }) {
  return { character: await characterLibraryStore.require(args.characterId) };
}

export async function cartoonCharacterUpdate(args: {
  characterId: string;
  name?: string;
  description?: string;
  tags?: string[];
  defaultAction?: string;
  defaultExpression?: string;
}) {
  const patch: Record<string, unknown> = {};
  if (args.name) patch.name = args.name;
  if (args.description !== undefined) patch.description = args.description;
  if (args.tags) patch.tags = args.tags;
  if (args.defaultAction) patch.defaultAction = ActionSchema.parse(args.defaultAction);
  if (args.defaultExpression) {
    patch.defaultExpression = ExpressionSchema.parse(args.defaultExpression);
  }
  return { character: await characterLibraryStore.update(args.characterId, patch) };
}

export async function cartoonCharacterDuplicate(args: { characterId: string; name?: string }) {
  return { character: await characterLibraryStore.duplicate(args.characterId, args.name) };
}

export async function cartoonCharacterDelete(args: { characterId: string }) {
  return { deleted: await characterLibraryStore.delete(args.characterId) };
}

export async function cartoonCharacterCustomize(args: {
  characterId: string;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  eyeColor?: string;
  hairColor?: string;
  scale?: number;
  proportions?: Partial<CharacterAppearance['proportions']>;
}) {
  const existing = await characterLibraryStore.require(args.characterId);
  const appearance: CharacterAppearance = {
    ...existing.appearance,
    ...(args.primaryColor ? { primaryColor: args.primaryColor } : {}),
    ...(args.secondaryColor ? { secondaryColor: args.secondaryColor } : {}),
    ...(args.accentColor ? { accentColor: args.accentColor } : {}),
    ...(args.eyeColor ? { eyeColor: args.eyeColor } : {}),
    ...(args.hairColor ? { hairColor: args.hairColor } : {}),
    ...(args.scale ? { scale: args.scale } : {}),
    proportions: { ...existing.appearance.proportions, ...args.proportions },
  };
  return {
    character: await characterLibraryStore.update(args.characterId, { appearance }),
  };
}

export async function cartoonCharacterSetExpression(args: {
  characterId: string;
  expression: string;
}) {
  return {
    character: await characterLibraryStore.update(args.characterId, {
      defaultExpression: ExpressionSchema.parse(args.expression),
    }),
  };
}

export async function cartoonCharacterSetProportions(args: {
  characterId: string;
  proportions: Partial<CharacterAppearance['proportions']>;
}) {
  const existing = await characterLibraryStore.require(args.characterId);
  return {
    character: await characterLibraryStore.update(args.characterId, {
      appearance: {
        ...existing.appearance,
        proportions: { ...existing.appearance.proportions, ...args.proportions },
      },
    }),
  };
}

export async function cartoonCharacterImport(args: { archive: unknown }) {
  return { character: await characterLibraryStore.importJson(args.archive) };
}

export async function cartoonCharacterExport(args: {
  characterId: string;
  format?: 'json' | 'glb';
  filename?: string;
}) {
  const format = args.format ?? 'json';
  if (format === 'json') {
    const json = await characterLibraryStore.exportJson(args.characterId);
    const filename = args.filename ?? `${args.characterId}.json`;
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      throw new Error('Invalid filename');
    }
    const outPath = resolveWorkspacePath('exports', filename);
    await ensureDir(resolveWorkspacePath('exports'));
    await fs.writeFile(outPath, json, 'utf8');
    return { path: outPath, format: 'json' };
  }

  const def = await characterLibraryStore.require(args.characterId);
  const instance = definitionToInstance(def, { id: `export_${def.id}` });
  const rig = createCharacter(instance);
  try {
    const buf = await exportRigToGlb(rig);
    const filename = args.filename ?? `${args.characterId}.glb`;
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      throw new Error('Invalid filename');
    }
    const outPath = resolveWorkspacePath('exports', filename);
    await ensureDir(resolveWorkspacePath('exports'));
    await fs.writeFile(outPath, Buffer.from(buf));
    return { path: outPath, format: 'glb', bytes: buf.byteLength };
  } finally {
    rig.dispose();
  }
}

export async function cartoonCharacterPreview(args: { characterId: string }) {
  const character = await characterLibraryStore.require(args.characterId);
  const clips = listAnimationClips(character.kind).map((c) => c.id);
  return {
    characterId: character.id,
    name: character.name,
    kind: character.kind,
    appearance: character.appearance,
    supportedClips: clips,
  };
}

export async function cartoonCharacterAssignAnimation(args: {
  characterId: string;
  animationId: string;
}) {
  const clip = getAnimationClip(args.animationId as never);
  if (!clip) throw new Error(`Unknown animation: ${args.animationId}`);
  const character = await characterLibraryStore.require(args.characterId);
  if (!clip.supportedKinds.includes(character.kind)) {
    throw new Error(`Animation ${clip.id} not supported for ${character.kind}`);
  }
  return {
    character: await characterLibraryStore.update(args.characterId, {
      defaultAction: clip.action,
    }),
    clip,
  };
}

export async function cartoonCharacterListAnimations(args: { kind?: string }) {
  const kind = args.kind ? CharacterKindSchema.parse(args.kind) : undefined;
  return { animations: listAnimationClips(kind) };
}

export async function cartoonCharacterGetAnimation(args: { animationId: string }) {
  const clip = getAnimationClip(args.animationId as never);
  if (!clip) throw new Error(`Unknown animation: ${args.animationId}`);
  return { animation: clip };
}

export async function cartoonCharacterAddToScene(args: {
  projectId: string;
  sceneId: string;
  characterId: string;
}) {
  const def = await characterLibraryStore.require(args.characterId);
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  const instance = definitionToInstance(def, {
    id: createId('char'),
    position: { x: scene.characters.length * 1.5 - 2, y: 0, z: 0 },
  });
  scene.characters.push(instance);
  if (!project.characterProfiles.some((p) => p.id === def.id)) {
    project.characterProfiles.push(def);
  }
  await projectRepo.save(project);
  return { character: instance, libraryCharacterId: def.id };
}

// —— P003 Film Director ——

export async function cartoonFilmCreate(args: {
  prompt: string;
  title?: string;
  genre?: string;
  targetDuration?: number;
  templateId?: string;
  style?: string;
}) {
  const director = new DeterministicFilmDirector();
  const { project, storyboard, continuity } = await director.createFilmProject({
    prompt: args.prompt,
    title: args.title,
    genre: args.genre ? FilmGenreSchema.parse(args.genre) : undefined,
    targetDuration: args.targetDuration,
    templateId: args.templateId,
    style: args.style ? StylePresetIdSchema.parse(args.style) : undefined,
  });
  const saved = await projectRepo.save(project);
  return {
    projectId: saved.metadata.id,
    project: saved,
    storyboard,
    continuity,
    duration: totalFilmDuration(saved),
  };
}

export async function cartoonFilmGet(args: { projectId: string }) {
  const project = await projectRepo.require(args.projectId);
  return {
    project,
    film: project.film ?? null,
    duration: totalFilmDuration(project),
    continuity: validateFilmContinuity(project),
  };
}

export async function cartoonFilmList() {
  const projects = await projectRepo.list();
  return {
    films: projects
      .filter((p) => p.film || p.metadata.tags?.includes('film-director'))
      .map((p) => ({
        id: p.metadata.id,
        name: p.metadata.name,
        genre: p.film?.genre,
        duration: totalFilmDuration(p),
        sceneCount: p.scenes.length,
        updatedAt: p.metadata.updatedAt,
      })),
  };
}

export async function cartoonFilmUpdate(args: {
  projectId: string;
  title?: string;
  description?: string;
  genre?: string;
  targetDuration?: number;
}) {
  const project = await projectRepo.require(args.projectId);
  if (args.title) {
    project.metadata.name = args.title;
    if (project.film) project.film.title = args.title;
  }
  if (args.description !== undefined) {
    project.metadata.description = args.description;
    if (project.film) project.film.description = args.description;
  }
  if (!project.film) {
    project.film = {
      schemaVersion: 1,
      description: project.metadata.description,
      genre: 'shortCartoon',
      targetDuration: totalFilmDuration(project) || 60,
      aspectRatio: '16:9',
      fps: 24,
      resolution: { width: 1280, height: 720 },
      visualStyle: project.style,
    };
  }
  if (args.genre) project.film.genre = FilmGenreSchema.parse(args.genre);
  if (args.targetDuration) project.film.targetDuration = args.targetDuration;
  return { project: await projectRepo.save(project) };
}

export async function cartoonFilmDelete(args: { projectId: string }) {
  return { deleted: await projectRepo.delete(args.projectId) };
}

export async function cartoonFilmGenerateStoryboard(args: {
  projectId?: string;
  prompt: string;
  title?: string;
  genre?: string;
  targetDuration?: number;
  templateId?: string;
}) {
  const director = new DeterministicFilmDirector();
  const { project, storyboard, continuity } = await director.createFilmProject({
    prompt: args.prompt,
    title: args.title,
    genre: args.genre ? FilmGenreSchema.parse(args.genre) : undefined,
    targetDuration: args.targetDuration,
    templateId: args.templateId,
  });
  if (args.projectId) {
    const existing = await projectRepo.require(args.projectId);
    existing.storyboard = storyboard;
    existing.scenes = project.scenes;
    existing.characterProfiles = project.characterProfiles;
    existing.timeline = project.timeline;
    existing.film = project.film;
    existing.prompt = args.prompt;
    const saved = await projectRepo.save(syncTimelineDuration(existing));
    return { project: saved, storyboard, continuity };
  }
  const saved = await projectRepo.save(project);
  return { project: saved, storyboard, continuity };
}

export async function cartoonFilmGetStoryboard(args: { projectId: string }) {
  const project = await projectRepo.require(args.projectId);
  return { storyboard: project.storyboard ?? null };
}

export async function cartoonFilmAddScene(args: {
  projectId: string;
  title: string;
  duration?: number;
  environment?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  const scene: ProjectDocument['scenes'][number] = {
    id: createId('scene'),
    title: args.title,
    description: '',
    duration: args.duration ?? 4,
    environment: args.environment ? EnvironmentKindSchema.parse(args.environment) : 'jungle',
    backgroundColor: '#87ceeb',
    timeOfDay: 'day',
    weather: 'clear',
    characters: [],
    props: [],
    camera: {
      type: 'perspective',
      position: { x: 8, y: 6, z: 12 },
      lookAt: { x: 0, y: 1, z: 0 },
      fov: 45,
      near: 0.1,
      far: 500,
      keyframes: [],
    },
    shots: [],
    lighting: {
      ambient: { color: '#88aacc', intensity: 0.5 },
      lights: [],
      shadows: true,
    },
    transitionIn: 'cut',
    transitionOut: 'cut',
    transitionInEffect: { type: 'cut', duration: 0, easing: 'easeInOut' },
    transitionOutEffect: { type: 'cut', duration: 0, easing: 'easeInOut' },
    audioTrackIds: [],
    subtitleIds: [],
  };
  project.scenes.push(scene);
  return { project: await projectRepo.save(syncTimelineDuration(project)), scene };
}

export async function cartoonFilmUpdateScene(args: {
  projectId: string;
  sceneId: string;
  title?: string;
  description?: string;
  duration?: number;
  environment?: string;
  transitionOut?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  if (args.title) scene.title = args.title;
  if (args.description !== undefined) scene.description = args.description;
  if (args.duration) scene.duration = args.duration;
  if (args.environment) scene.environment = EnvironmentKindSchema.parse(args.environment);
  if (args.transitionOut) {
    const type = TransitionSchema.parse(args.transitionOut);
    scene.transitionOut = type;
    scene.transitionOutEffect = {
      type,
      duration: type === 'cut' ? 0 : 0.5,
      easing: 'easeInOut',
    };
  }
  return { project: await projectRepo.save(syncTimelineDuration(project)), scene };
}

export async function cartoonFilmDeleteScene(args: { projectId: string; sceneId: string }) {
  const project = await projectRepo.require(args.projectId);
  project.scenes = project.scenes.filter((s) => s.id !== args.sceneId);
  return { project: await projectRepo.save(syncTimelineDuration(project)) };
}

export async function cartoonFilmReorderScenes(args: { projectId: string; sceneIds: string[] }) {
  const project = await projectRepo.require(args.projectId);
  const map = new Map(project.scenes.map((s) => [s.id, s]));
  const next = args.sceneIds.map((id) => {
    const scene = map.get(id);
    if (!scene) throw new Error(`Unknown scene ${id}`);
    return scene;
  });
  if (next.length !== project.scenes.length) {
    throw new Error('sceneIds must include every scene exactly once');
  }
  project.scenes = next;
  return { project: await projectRepo.save(syncTimelineDuration(project)) };
}

export async function cartoonFilmAddShot(args: {
  projectId: string;
  sceneId: string;
  name?: string;
  shotType?: string;
  movement?: string;
  start?: number;
  duration?: number;
}) {
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  const shot = FilmShotSchema.parse({
    id: createId('shot'),
    name: args.name ?? `Shot ${scene.shots.length + 1}`,
    shotType: args.shotType ? CameraShotTypeSchema.parse(args.shotType) : 'medium',
    movement: args.movement ? CameraMovementSchema.parse(args.movement) : 'static',
    start: args.start ?? 0,
    duration: args.duration ?? 2,
  });
  scene.shots.push(shot);
  return { project: await projectRepo.save(project), shot };
}

export async function cartoonFilmUpdateShot(args: {
  projectId: string;
  sceneId: string;
  shotId: string;
  name?: string;
  shotType?: string;
  movement?: string;
  start?: number;
  duration?: number;
  description?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  const shot = scene.shots.find((s) => s.id === args.shotId);
  if (!shot) throw new Error('Shot not found');
  if (args.name) shot.name = args.name;
  if (args.description !== undefined) shot.description = args.description;
  if (args.shotType) shot.shotType = CameraShotTypeSchema.parse(args.shotType);
  if (args.movement) shot.movement = CameraMovementSchema.parse(args.movement);
  if (args.start !== undefined) shot.start = args.start;
  if (args.duration !== undefined) shot.duration = args.duration;
  return { project: await projectRepo.save(project), shot };
}

export async function cartoonFilmReorderShots(args: {
  projectId: string;
  sceneId: string;
  shotIds: string[];
}) {
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  const map = new Map(scene.shots.map((s) => [s.id, s]));
  scene.shots = args.shotIds.map((id) => {
    const shot = map.get(id);
    if (!shot) throw new Error(`Unknown shot ${id}`);
    return shot;
  });
  return { project: await projectRepo.save(project) };
}

export async function cartoonFilmSetCamera(args: {
  projectId: string;
  sceneId: string;
  shotId: string;
  shotType?: string;
  movement?: string;
  characterFocusId?: string;
}) {
  return cartoonFilmUpdateShot({
    projectId: args.projectId,
    sceneId: args.sceneId,
    shotId: args.shotId,
    shotType: args.shotType,
    movement: args.movement,
    description: args.characterFocusId ? `Focus ${args.characterFocusId}` : undefined,
  }).then(async (result) => {
    if (args.characterFocusId) {
      const project = await projectRepo.require(args.projectId);
      const scene = project.scenes.find((s) => s.id === args.sceneId);
      const shot = scene?.shots.find((s) => s.id === args.shotId);
      if (shot) {
        shot.characterFocusId = args.characterFocusId;
        await projectRepo.save(project);
      }
    }
    return result;
  });
}

export async function cartoonFilmSetTransition(args: {
  projectId: string;
  sceneId: string;
  side: 'in' | 'out';
  type: string;
  duration?: number;
}) {
  const project = await projectRepo.require(args.projectId);
  const scene = project.scenes.find((s) => s.id === args.sceneId);
  if (!scene) throw new Error('Scene not found');
  const type = TransitionSchema.parse(args.type);
  const effect = {
    type,
    duration: args.duration ?? (type === 'cut' ? 0 : 0.5),
    easing: 'easeInOut' as const,
  };
  if (args.side === 'in') {
    scene.transitionIn = type;
    scene.transitionInEffect = effect;
  } else {
    scene.transitionOut = type;
    scene.transitionOutEffect = effect;
  }
  return { project: await projectRepo.save(project), effect };
}

export async function cartoonFilmValidateContinuity(args: { projectId: string }) {
  const project = await projectRepo.require(args.projectId);
  const report = validateFilmContinuity(project);
  if (project.film) {
    project.film.continuityCheckedAt = report.checkedAt;
    await projectRepo.save(project);
  }
  return { continuity: report };
}

export async function cartoonFilmPreview(args: { projectId: string }) {
  const project = await projectRepo.require(args.projectId);
  return {
    projectId: project.metadata.id,
    duration: totalFilmDuration(project),
    fps: project.film?.fps ?? project.timeline.fps,
    scenes: project.scenes.map((s) => ({
      id: s.id,
      title: s.title,
      duration: s.duration,
      shotCount: s.shots.length,
      transitionOut: s.transitionOutEffect ?? { type: s.transitionOut, duration: 0 },
    })),
    continuity: validateFilmContinuity(project),
  };
}

export async function cartoonFilmRender(args: {
  projectId: string;
  preset?: 'preview' | 'standard' | 'fullHd' | 'ultraHd' | 'high';
  profileId?: 'preview' | 'standard' | 'high' | 'ultra';
  format?: 'mp4' | 'webm' | 'pngSequence';
  sceneId?: string;
  idempotencyKey?: string;
  includeAudio?: boolean;
}) {
  const project = await projectRepo.require(args.projectId);
  if (args.sceneId) {
    const scene = project.scenes.find((s) => s.id === args.sceneId);
    if (!scene) throw new Error('Scene not found');
  }
  const job = await renderService.createJob({
    projectId: args.projectId,
    sceneId: args.sceneId,
    preset: args.preset ?? 'preview',
    profileId: args.profileId,
    format: args.format ?? 'mp4',
    idempotencyKey: args.idempotencyKey,
    includeAudio: args.includeAudio,
  });
  return { job };
}

// —— P004 Audio / Dialogue / Lip-sync ——

function ensureAudioDefaults(project: ProjectDocument): void {
  if (!project.audio.voiceProfiles?.length) {
    project.audio.voiceProfiles = structuredClone(DEFAULT_VOICE_PROFILES);
  }
  project.audio.assets ??= [];
  project.audio.dialogue ??= [];
  project.audio.tracks ??= [];
  project.audio.mix ??= {
    masterVolume: project.audio.masterVolume ?? 1,
    dialogueDuckDb: -9,
    duckingEnabled: true,
    musicFadeIn: 0.5,
    musicFadeOut: 0.5,
  };
}

export async function cartoonAudioAssetImport(args: {
  projectId: string;
  filename: string;
  mimeType: string;
  base64Data: string;
  kind?: 'dialogue' | 'music' | 'sfx' | 'ambiance' | 'narration' | 'other';
  name?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const raw = Buffer.from(args.base64Data, 'base64');
  const { extension, mimeType } = validateAudioUpload({
    filename: args.filename,
    mimeType: args.mimeType,
    byteSize: raw.byteLength,
  });
  const id = createId('aud');
  const relativePath = audioRelativePath(id, extension);
  const abs = resolveWorkspacePath(relativePath);
  await ensureDir(path.dirname(abs));
  await fs.writeFile(abs, raw);
  const asset = {
    id,
    name: args.name ?? args.filename,
    kind: args.kind ?? 'other',
    mimeType,
    extension,
    relativePath,
    byteSize: raw.byteLength,
    duration: 0,
    source: 'upload' as const,
    createdAt: nowIso(),
  };
  project.audio.assets.push(asset);
  await projectRepo.save(project);
  return { asset };
}

export async function cartoonAudioAssetList(args: { projectId: string }) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  return { assets: project.audio.assets };
}

export async function cartoonAudioAssetGet(args: { projectId: string; assetId: string }) {
  const project = await projectRepo.require(args.projectId);
  const asset = project.audio.assets?.find((a) => a.id === args.assetId);
  if (!asset) throw new Error('Audio asset not found');
  return { asset };
}

export async function cartoonAudioAssetDelete(args: { projectId: string; assetId: string }) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const asset = project.audio.assets.find((a) => a.id === args.assetId);
  if (!asset) throw new Error('Audio asset not found');
  project.audio.assets = project.audio.assets.filter((a) => a.id !== args.assetId);
  try {
    await fs.unlink(resolveWorkspacePath(asset.relativePath));
  } catch {
    /* missing file ok */
  }
  await projectRepo.save(project);
  return { deleted: true, assetId: args.assetId };
}

export async function cartoonVoiceProfileCreate(args: {
  projectId: string;
  name: string;
  description?: string;
  characterId?: string;
  language?: string;
  provider?: 'espeak' | 'browser' | 'external' | 'recording';
  voiceId?: string;
  pitch?: number;
  speed?: number;
  volume?: number;
  style?: string;
  emotion?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const profile: VoiceProfile = {
    id: createId('voice'),
    name: args.name,
    description: args.description ?? '',
    characterId: args.characterId,
    language: args.language ?? 'en',
    provider: args.provider ?? 'espeak',
    voiceId: args.voiceId ?? 'en',
    pitch: args.pitch ?? 1,
    speed: args.speed ?? 1,
    volume: args.volume ?? 1,
    style: args.style ?? 'cartoon',
    emotion: (args.emotion as VoiceProfile['emotion']) ?? 'neutral',
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  project.audio.voiceProfiles.push(profile);
  await projectRepo.save(project);
  return { profile };
}

export async function cartoonVoiceProfileList(args: { projectId: string }) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  return { voiceProfiles: project.audio.voiceProfiles };
}

export async function cartoonVoiceProfileUpdate(args: {
  projectId: string;
  voiceProfileId: string;
  name?: string;
  description?: string;
  characterId?: string;
  pitch?: number;
  speed?: number;
  volume?: number;
  voiceId?: string;
  emotion?: string;
  style?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const profile = project.audio.voiceProfiles.find((v) => v.id === args.voiceProfileId);
  if (!profile) throw new Error('Voice profile not found');
  if (args.name !== undefined) profile.name = args.name;
  if (args.description !== undefined) profile.description = args.description;
  if (args.characterId !== undefined) profile.characterId = args.characterId;
  if (args.pitch !== undefined) profile.pitch = args.pitch;
  if (args.speed !== undefined) profile.speed = args.speed;
  if (args.volume !== undefined) profile.volume = args.volume;
  if (args.voiceId !== undefined) profile.voiceId = args.voiceId;
  if (args.style !== undefined) profile.style = args.style;
  if (args.emotion !== undefined) profile.emotion = args.emotion as VoiceProfile['emotion'];
  profile.updatedAt = nowIso();
  await projectRepo.save(project);
  return { profile };
}

export async function cartoonDialogueCreate(args: {
  projectId: string;
  characterId: string;
  text: string;
  voiceProfileId?: string;
  start?: number;
  duration?: number;
  emotion?: DialogueEmotion;
  sceneId?: string;
  shotId?: string;
  language?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const voice =
    project.audio.voiceProfiles.find((v) => v.id === args.voiceProfileId) ??
    project.audio.voiceProfiles.find((v) => v.characterId === args.characterId);
  const duration = args.duration ?? estimateSpeechDuration(args.text, voice?.speed ?? 1);
  const clip: DialogueClip = {
    id: createId('dlg'),
    characterId: args.characterId,
    text: args.text,
    voiceProfileId: voice?.id ?? args.voiceProfileId,
    start: args.start ?? 0,
    duration,
    playbackRate: 1,
    volume: 1,
    language: args.language ?? 'en',
    emotion: args.emotion ?? 'neutral',
    subtitleText: args.text,
    sceneId: args.sceneId,
    shotId: args.shotId,
    speechSource: 'placeholder',
    lipSync: generateApproximateLipSync(args.text, duration),
  };
  project.audio.dialogue.push(clip);
  project.audio.subtitles = dialogueToSubtitles(project.audio.dialogue);
  await projectRepo.save(project);
  return { dialogue: clip };
}

export async function cartoonDialogueUpdate(args: {
  projectId: string;
  dialogueId: string;
  text?: string;
  start?: number;
  duration?: number;
  volume?: number;
  playbackRate?: number;
  subtitleText?: string;
  sceneId?: string;
  shotId?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const clip = project.audio.dialogue.find((d) => d.id === args.dialogueId);
  if (!clip) throw new Error('Dialogue not found');
  if (args.text !== undefined) clip.text = args.text;
  if (args.start !== undefined) clip.start = args.start;
  if (args.duration !== undefined) clip.duration = args.duration;
  if (args.volume !== undefined) clip.volume = args.volume;
  if (args.playbackRate !== undefined) clip.playbackRate = args.playbackRate;
  if (args.subtitleText !== undefined) clip.subtitleText = args.subtitleText;
  if (args.sceneId !== undefined) clip.sceneId = args.sceneId;
  if (args.shotId !== undefined) clip.shotId = args.shotId;
  if (args.text !== undefined || args.duration !== undefined) {
    clip.lipSync = generateApproximateLipSync(clip.text, clip.duration);
  }
  project.audio.subtitles = dialogueToSubtitles(project.audio.dialogue);
  await projectRepo.save(project);
  return { dialogue: clip };
}

export async function cartoonDialogueDelete(args: { projectId: string; dialogueId: string }) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  project.audio.dialogue = project.audio.dialogue.filter((d) => d.id !== args.dialogueId);
  project.audio.subtitles = dialogueToSubtitles(project.audio.dialogue);
  await projectRepo.save(project);
  return { deleted: true, dialogueId: args.dialogueId };
}

export async function cartoonDialogueGenerateSpeech(args: {
  projectId: string;
  dialogueId: string;
}) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const clip = project.audio.dialogue.find((d) => d.id === args.dialogueId);
  if (!clip) throw new Error('Dialogue not found');
  const profile =
    project.audio.voiceProfiles.find((v) => v.id === clip.voiceProfileId) ??
    project.audio.voiceProfiles.find((v) => v.characterId === clip.characterId) ??
    DEFAULT_VOICE_PROFILES[0]!;
  const assetId = createId('aud');
  const relativePath = audioRelativePath(assetId, '.wav');
  const abs = resolveWorkspacePath(relativePath);
  await ensureDir(path.dirname(abs));
  const tts = new EspeakTtsProvider();
  const result = await tts.synthesize(clip.text, profile, abs);
  const asset = {
    id: assetId,
    name: `tts_${clip.id}`,
    kind: 'dialogue' as const,
    mimeType: 'audio/wav',
    extension: '.wav',
    relativePath,
    byteSize: result.bytes,
    duration: clip.duration,
    sampleRate: 22050,
    channels: 1,
    source: 'tts' as const,
    createdAt: nowIso(),
  };
  project.audio.assets.push(asset);
  clip.audioAssetId = assetId;
  clip.speechSource = result.provider === 'espeak' ? 'tts' : 'placeholder';
  clip.voiceProfileId = profile.id;
  clip.lipSync = generateApproximateLipSync(clip.text, clip.duration);
  await projectRepo.save(project);
  return {
    dialogue: clip,
    asset,
    provider: result.provider,
    note:
      result.note ??
      'Real WAV via espeak-ng. Lip-sync remains approximate text-duration unless provider phonemes available.',
  };
}

export async function cartoonDialogueAssignVoice(args: {
  projectId: string;
  dialogueId: string;
  voiceProfileId: string;
}) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const clip = project.audio.dialogue.find((d) => d.id === args.dialogueId);
  if (!clip) throw new Error('Dialogue not found');
  const profile = project.audio.voiceProfiles.find((v) => v.id === args.voiceProfileId);
  if (!profile) throw new Error('Voice profile not found');
  clip.voiceProfileId = profile.id;
  await projectRepo.save(project);
  return { dialogue: clip, voiceProfile: profile };
}

export async function cartoonDialogueGenerateLipsync(args: {
  projectId: string;
  dialogueId: string;
}) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const clip = project.audio.dialogue.find((d) => d.id === args.dialogueId);
  if (!clip) throw new Error('Dialogue not found');
  clip.lipSync = generateApproximateLipSync(clip.text, clip.duration);
  await projectRepo.save(project);
  return {
    dialogue: clip,
    lipSync: clip.lipSync,
    accuracy: 'approximate',
    note: 'Text-duration viseme estimate — not phoneme-aligned.',
  };
}

export async function cartoonDialogueSetEmotion(args: {
  projectId: string;
  dialogueId: string;
  emotion: DialogueEmotion;
}) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const clip = project.audio.dialogue.find((d) => d.id === args.dialogueId);
  if (!clip) throw new Error('Dialogue not found');
  clip.emotion = args.emotion;
  await projectRepo.save(project);
  return { dialogue: clip };
}

export async function cartoonAudioTrackCreate(args: {
  projectId: string;
  name: string;
  kind: 'dialogue' | 'narration' | 'sfx' | 'music' | 'ambiance' | 'character';
  characterId?: string;
  volume?: number;
}) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const track = {
    id: createId('atrack'),
    name: args.name,
    kind: args.kind,
    clipIds: [] as string[],
    dialogueIds: [] as string[],
    volume: args.volume ?? 1,
    muted: false,
    solo: false,
    characterId: args.characterId,
    order: project.audio.tracks.length,
  };
  project.audio.tracks.push(track);
  await projectRepo.save(project);
  return { track };
}

export async function cartoonAudioTrackUpdate(args: {
  projectId: string;
  trackId: string;
  volume?: number;
  muted?: boolean;
  solo?: boolean;
  name?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const track = project.audio.tracks.find((t) => t.id === args.trackId);
  if (!track) throw new Error('Audio track not found');
  if (args.volume !== undefined) track.volume = args.volume;
  if (args.muted !== undefined) track.muted = args.muted;
  if (args.solo !== undefined) track.solo = args.solo;
  if (args.name !== undefined) track.name = args.name;
  await projectRepo.save(project);
  return { track };
}

export async function cartoonAudioMixPreview(args: { projectId: string; duration?: number }) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const duration =
    args.duration ?? Math.max(1, totalFilmDuration(project) || project.timeline.duration || 1);
  const dialogueWavPaths: Record<string, string> = {};
  for (const d of project.audio.dialogue) {
    if (!d.audioAssetId) continue;
    const asset = project.audio.assets.find((a) => a.id === d.audioAssetId);
    if (asset) dialogueWavPaths[d.id] = resolveWorkspacePath(asset.relativePath);
  }
  const clips = project.audio.clips.map((c) => ({
    ...c,
    src:
      c.src?.startsWith('/') || (c.src && path.isAbsolute(c.src))
        ? c.src
        : c.src
          ? resolveWorkspacePath(c.src)
          : undefined,
  }));
  const wav = await mixProjectAudioToWav({
    clips,
    dialogue: project.audio.dialogue,
    dialogueWavPaths,
    duration,
    mix: project.audio.mix,
  });
  const outRel = path.posix.join('render-output', 'mix-preview', `${project.metadata.id}.wav`);
  const outAbs = resolveWorkspacePath(outRel);
  await ensureDir(path.dirname(outAbs));
  await fs.writeFile(outAbs, Buffer.from(wav));
  return {
    relativePath: outRel,
    duration,
    byteSize: wav.byteLength,
    duckingEnabled: project.audio.mix?.duckingEnabled ?? true,
  };
}

export async function cartoonSubtitleGenerate(args: { projectId: string }) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  project.audio.subtitles = dialogueToSubtitles(project.audio.dialogue);
  await projectRepo.save(project);
  return { subtitles: project.audio.subtitles };
}

export async function cartoonSubtitleExport(args: { projectId: string; format: 'srt' | 'vtt' }) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  const cues = project.audio.subtitles.length
    ? project.audio.subtitles
    : dialogueToSubtitles(project.audio.dialogue);
  const body = args.format === 'srt' ? exportSrt(cues) : exportVtt(cues);
  const rel = path.posix.join(
    'render-output',
    'subtitles',
    `${project.metadata.id}.${args.format}`,
  );
  const abs = resolveWorkspacePath(rel);
  await ensureDir(path.dirname(abs));
  await fs.writeFile(abs, body, 'utf8');
  return {
    relativePath: rel,
    format: args.format,
    cueCount: cues.length,
    preview: body.slice(0, 400),
  };
}

export async function cartoonFilmAudioRender(args: {
  projectId: string;
  preset?: 'preview' | 'standard' | 'fullHd' | 'ultraHd' | 'high';
  idempotencyKey?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  ensureAudioDefaults(project);
  // Ensure lip-sync exists before render
  for (const d of project.audio.dialogue) {
    if (!d.lipSync?.events?.length) {
      d.lipSync = generateApproximateLipSync(d.text, d.duration);
    }
  }
  await projectRepo.save(project);
  return cartoonFilmRender({
    projectId: args.projectId,
    preset: args.preset ?? 'preview',
    format: 'mp4',
    idempotencyKey: args.idempotencyKey,
  });
}

// —— P005 Production Rendering ——

export async function cartoonRenderSubmit(args: {
  projectId: string;
  profileId?: 'preview' | 'standard' | 'high' | 'ultra';
  sceneId?: string;
  shotId?: string;
  format?: 'mp4' | 'webm' | 'pngSequence';
  includeAudio?: boolean;
  burnSubtitles?: boolean;
  priority?: 'low' | 'normal' | 'high' | 'urgent';
  maxSeconds?: number;
  idempotencyKey?: string;
}) {
  return cartoonCreateRenderJob({
    projectId: args.projectId,
    sceneId: args.sceneId,
    shotId: args.shotId,
    profileId: args.profileId ?? 'preview',
    format: args.format,
    includeAudio: args.includeAudio,
    burnSubtitles: args.burnSubtitles,
    priority: args.priority,
    maxSeconds: args.maxSeconds,
    idempotencyKey: args.idempotencyKey,
  });
}

export async function cartoonRenderList(args: {
  limit?: number;
  projectId?: string;
  status?: string;
}) {
  return cartoonListRenderJobs(args);
}

export async function cartoonRenderGet(args: { jobId: string }) {
  return cartoonGetRenderJob(args);
}

export async function cartoonRenderCancel(args: { jobId: string }) {
  return cartoonCancelRenderJob(args);
}

export async function cartoonRenderRetry(args: { jobId: string }) {
  return { job: await renderService.retryJob(args.jobId) };
}

export async function cartoonRenderPrioritize(args: {
  jobId: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
}) {
  return { job: await renderService.prioritizeJob(args.jobId, args.priority) };
}

export async function cartoonRenderProfiles() {
  return {
    profiles: listProductionProfiles(),
    limits: { maxWidth: LIMITS.maxWidth, maxHeight: LIMITS.maxHeight },
    note: 'ultra/4K is hardware-dependent and refused when above host limits.',
  };
}

export async function cartoonRenderValidate(args: {
  profileId: 'preview' | 'standard' | 'high' | 'ultra';
}) {
  const result = validateProductionProfile(args.profileId, {
    maxWidth: LIMITS.maxWidth,
    maxHeight: LIMITS.maxHeight,
  });
  return result;
}

export async function cartoonRenderPreview(args: {
  projectId: string;
  sceneId?: string;
  idempotencyKey?: string;
}) {
  return cartoonCreateRenderJob({
    projectId: args.projectId,
    sceneId: args.sceneId,
    profileId: 'preview',
    preset: 'preview',
    format: 'mp4',
    maxSeconds: Math.min(5, LIMITS.maxRenderSeconds),
    priority: 'high',
    idempotencyKey: args.idempotencyKey,
  });
}

export async function cartoonRenderHistory(args: { projectId?: string; limit?: number }) {
  const jobs = await renderService.listJobs(args.limit ?? 50, { projectId: args.projectId });
  return {
    jobs: jobs.filter((j) => ['completed', 'failed', 'cancelled'].includes(j.status)),
  };
}

export async function cartoonRenderArtifactList(args: {
  projectId?: string;
  jobId?: string;
  limit?: number;
}) {
  return { artifacts: await artifactStore.list(args) };
}

export async function cartoonRenderArtifactGet(args: { artifactId: string }) {
  const artifact = await artifactStore.get(args.artifactId);
  if (!artifact) throw new Error('Artifact not found');
  return { artifact };
}

export async function cartoonRenderWorkerStatus() {
  return workerSystemStatus();
}

export async function cartoonRenderSystemStatus() {
  return renderService.systemStatus();
}

export async function cartoonRenderQueuePause() {
  return renderService.pauseQueue();
}

export async function cartoonRenderQueueResume() {
  return renderService.resumeQueue();
}

// —— P006 Agent Ecosystem ——

export async function cartoonAgentCapabilities() {
  const { buildCapabilityManifest } = await import('../agent/capabilities.js');
  const { TOOL_COUNT } = await import('./register.js');
  const { PROMPT_COUNT } = await import('../prompts/register.js');
  return buildCapabilityManifest({ toolCount: TOOL_COUNT, promptCount: PROMPT_COUNT });
}

export async function cartoonAgentWorkflowList() {
  const { listWorkflowDefinitions } = await import('../agent/workflows.js');
  return { workflows: listWorkflowDefinitions() };
}

export async function cartoonAgentWorkflowExecute(args: {
  workflowId: string;
  inputs?: Record<string, unknown>;
  idempotencyKey?: string;
}) {
  const { executeWorkflow } = await import('../agent/executor.js');
  const { AgentWorkflowIdSchema } = await import('@cartoon/shared-types');
  const workflowId = AgentWorkflowIdSchema.parse(args.workflowId);
  const run = await executeWorkflow(workflowId, args.inputs ?? {}, {
    idempotencyKey: args.idempotencyKey,
  });
  return { run };
}

export async function cartoonAgentWorkflowStatus(args: { runId: string }) {
  const { getWorkflowRun } = await import('../agent/executor.js');
  const run = await getWorkflowRun(args.runId);
  if (!run) throw new Error('Workflow run not found');
  return { run };
}

export async function cartoonAgentWorkflowCancel(args: { runId: string }) {
  const { cancelWorkflow } = await import('../agent/executor.js');
  return { run: await cancelWorkflow(args.runId) };
}

export async function cartoonAgentIntegrationStatus(args?: { clientId?: string }) {
  const { integrationStatus, getIntegration } = await import('../agent/integrations.js');
  if (args?.clientId) {
    const { AgentClientIdSchema } = await import('@cartoon/shared-types');
    const clientId = AgentClientIdSchema.parse(args.clientId);
    const integration = getIntegration(clientId);
    if (!integration) throw new Error('Unknown client');
    return { integration };
  }
  return integrationStatus();
}

export async function cartoonAgentProjectContext(args: { projectId: string }) {
  const project = await projectRepo.require(args.projectId);
  return {
    context: {
      projectId: project.metadata.id,
      name: project.metadata.name,
      updatedAt: project.metadata.updatedAt,
      duration: project.timeline.duration,
      sceneCount: project.scenes.length,
      scenes: project.scenes.map((s) => ({
        id: s.id,
        title: s.title,
        duration: s.duration,
        shotCount: s.shots.length,
        characterCount: s.characters.length,
      })),
      characters: (project.characterProfiles ?? []).map((c) => ({
        id: c.id,
        name: c.name,
        kind: c.kind,
      })),
      dialogueCount: project.audio?.dialogue?.length ?? 0,
      trackCount: project.audio?.tracks?.length ?? 0,
      film: project.film
        ? {
            genre: project.film.genre,
            targetDuration: project.film.targetDuration,
            fps: project.film.fps,
          }
        : null,
      storyboardPresent: Boolean(project.storyboard),
    },
  };
}

// —— P008 Animation Intelligence ——

function ensureAnimationIntelligence(project: {
  animationIntelligence?: import('@cartoon/shared-types').AnimationIntelligenceState;
}): import('@cartoon/shared-types').AnimationIntelligenceState {
  if (!project.animationIntelligence) {
    project.animationIntelligence = {
      layers: [],
      ikTargets: [],
      retargetMaps: [],
      actingCues: [],
    };
  }
  return project.animationIntelligence;
}

export async function cartoonAnimationListLayers(args: {
  projectId: string;
  characterId?: string;
}) {
  const project = await projectRepo.require(args.projectId);
  const state = ensureAnimationIntelligence(project);
  const layers = args.characterId
    ? state.layers.filter((l) => l.characterId === args.characterId)
    : state.layers;
  return {
    layers,
    ikTargets: args.characterId
      ? state.ikTargets.filter((t) => t.characterId === args.characterId)
      : state.ikTargets,
    actingCues: args.characterId
      ? state.actingCues.filter((c) => c.characterId === args.characterId)
      : state.actingCues,
    retargetMaps: state.retargetMaps,
  };
}

export async function cartoonAnimationUpsertLayer(args: {
  projectId: string;
  layer: {
    id?: string;
    name: string;
    kind: 'base' | 'facial' | 'ik' | 'retarget' | 'acting' | 'track';
    characterId: string;
    enabled?: boolean;
    weight?: number;
    start?: number;
    duration?: number;
    clipId?: string;
    expression?: string;
    action?: string;
  };
}) {
  const { AnimationLayerSchema } = await import('@cartoon/shared-types');
  const project = await projectRepo.require(args.projectId);
  const state = ensureAnimationIntelligence(project);
  const id = args.layer.id ?? createId('alyr');
  const parsed = AnimationLayerSchema.parse({ ...args.layer, id });
  const idx = state.layers.findIndex((l) => l.id === id);
  if (idx >= 0) state.layers[idx] = parsed;
  else state.layers.push(parsed);
  await projectRepo.save(project);
  return { layer: parsed };
}

export async function cartoonAnimationSetIkTarget(args: {
  projectId: string;
  target: {
    id?: string;
    characterId: string;
    chain: 'leftArm' | 'rightArm' | 'leftLeg' | 'rightLeg' | 'head' | 'tail';
    target: { x: number; y: number; z: number };
    enabled?: boolean;
    blend?: number;
    start?: number;
    duration?: number;
  };
}) {
  const { IkTargetSchema } = await import('@cartoon/shared-types');
  const project = await projectRepo.require(args.projectId);
  const state = ensureAnimationIntelligence(project);
  const id = args.target.id ?? createId('ik');
  const parsed = IkTargetSchema.parse({ ...args.target, id });
  const idx = state.ikTargets.findIndex((t) => t.id === id);
  if (idx >= 0) state.ikTargets[idx] = parsed;
  else state.ikTargets.push(parsed);
  await projectRepo.save(project);
  return { ikTarget: parsed };
}

export async function cartoonAnimationRetargetClip(args: {
  projectId: string;
  sourceKind: string;
  targetKind: string;
  name?: string;
  actionMap?: Record<string, string>;
}) {
  const { CharacterKindSchema, RetargetMapSchema } = await import('@cartoon/shared-types');
  const { buildDefaultRetargetMap } = await import('@cartoon/character-engine');
  const project = await projectRepo.require(args.projectId);
  const state = ensureAnimationIntelligence(project);
  const sourceKind = CharacterKindSchema.parse(args.sourceKind);
  const targetKind = CharacterKindSchema.parse(args.targetKind);
  const base = buildDefaultRetargetMap(sourceKind, targetKind);
  const parsed = RetargetMapSchema.parse({
    ...base,
    id: createId('rtmap'),
    name: args.name ?? base.name,
    actionMap: { ...base.actionMap, ...(args.actionMap ?? {}) },
  });
  state.retargetMaps.push(parsed);
  await projectRepo.save(project);
  return { retargetMap: parsed };
}

export async function cartoonAnimationAddActingCue(args: {
  projectId: string;
  cue: {
    id?: string;
    characterId: string;
    kind: 'emphasis' | 'glance' | 'gesture' | 'reaction' | 'hold';
    time: number;
    duration?: number;
    intensity?: number;
    expression?: string;
    notes?: string;
  };
}) {
  const { ActingCueSchema } = await import('@cartoon/shared-types');
  const project = await projectRepo.require(args.projectId);
  const state = ensureAnimationIntelligence(project);
  const id = args.cue.id ?? createId('act');
  const parsed = ActingCueSchema.parse({ ...args.cue, id });
  state.actingCues.push(parsed);
  await projectRepo.save(project);
  return { actingCue: parsed };
}

export async function cartoonAnimationPreview(args: {
  projectId: string;
  characterId: string;
  time?: number;
  sceneId?: string;
}) {
  const { previewAnimationState } = await import('@cartoon/character-engine');
  const { evaluateCharacterTracks } = await import('@cartoon/timeline-engine');
  const project = await projectRepo.require(args.projectId);
  const time = args.time ?? 0;
  let instance =
    project.scenes
      .flatMap((s) => s.characters.map((c) => ({ sceneId: s.id, character: c })))
      .find((x) => x.character.id === args.characterId)?.character ?? null;
  if (args.sceneId) {
    const scene = project.scenes.find((s) => s.id === args.sceneId);
    instance = scene?.characters.find((c) => c.id === args.characterId) ?? instance;
  }
  if (!instance) throw new Error(`Character not found: ${args.characterId}`);
  const summary = previewAnimationState(instance, time, project.animationIntelligence);
  const tracks = evaluateCharacterTracks(project.timeline, args.characterId, time);
  return {
    characterId: args.characterId,
    time,
    summary,
    trackSamples: tracks,
    layerCount: project.animationIntelligence?.layers.length ?? 0,
    note: 'JSON preview only — no GPU render. Use render tools for frames/video.',
  };
}
