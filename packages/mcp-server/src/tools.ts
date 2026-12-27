import fs from 'node:fs/promises';
import { runProductionPipeline, runQualityChecks } from '@cartoon/agent-orchestrator';
import { ProjectStore, serializeProject, parseProjectJson } from '@cartoon/project-core';
import { resolveDimensions } from '@cartoon/rendering-engine';
import {
  RenderConfigSchema,
  StylePresetIdSchema,
  type ProjectDocument,
} from '@cartoon/shared-types';
import { DeterministicMockDirector, storyboardToProject } from '@cartoon/storyboard-engine';
import { z } from 'zod';
import { ensureDir, resolveWorkspacePath } from './workspace.js';

const store = new ProjectStore();

export const toolSchemas = {
  create_project: z.object({
    name: z.string().min(1),
    prompt: z.string().default(''),
    style: StylePresetIdSchema.optional(),
  }),
  generate_storyboard: z.object({
    prompt: z.string().min(1),
    title: z.string().optional(),
    style: StylePresetIdSchema.optional(),
  }),
  create_scene: z.object({
    projectId: z.string().min(1),
    title: z.string().min(1),
    duration: z.number().positive().default(4),
    environment: z.string().default('jungle'),
  }),
  add_character: z.object({
    projectId: z.string().min(1),
    sceneId: z.string().min(1),
    kind: z.string().min(1),
    name: z.string().min(1),
  }),
  update_character: z.object({
    projectId: z.string().min(1),
    sceneId: z.string().min(1),
    characterId: z.string().min(1),
    action: z.string().optional(),
    expression: z.string().optional(),
  }),
  configure_animation: z.object({
    projectId: z.string().min(1),
    fps: z.number().int().positive().optional(),
  }),
  configure_camera: z.object({
    projectId: z.string().min(1),
    sceneId: z.string().min(1),
    fov: z.number().positive().optional(),
  }),
  configure_lighting: z.object({
    projectId: z.string().min(1),
    sceneId: z.string().min(1),
    ambientIntensity: z.number().nonnegative().optional(),
  }),
  preview_scene: z.object({
    projectId: z.string().min(1),
    sceneId: z.string().min(1),
  }),
  render_scene: z.object({
    projectId: z.string().min(1),
    sceneId: z.string().min(1),
    preset: z.enum(['preview', 'standard', 'fullHd', 'ultraHd']).default('preview'),
  }),
  render_animation: z.object({
    projectId: z.string().min(1),
    preset: z.enum(['preview', 'standard', 'fullHd', 'ultraHd']).default('preview'),
    format: z.enum(['mp4', 'webm', 'pngSequence']).default('mp4'),
  }),
  export_project: z.object({
    projectId: z.string().min(1),
    filename: z.string().default('project.json'),
  }),
  inspect_render: z.object({
    outputDir: z.string().min(1),
  }),
};

function requireProject(id: string): ProjectDocument {
  const project = store.get(id);
  if (!project) throw new Error(`Unknown project: ${id}`);
  return project;
}

export async function handleTool(
  name: keyof typeof toolSchemas,
  args: unknown,
): Promise<Record<string, unknown>> {
  switch (name) {
    case 'create_project': {
      const input = toolSchemas.create_project.parse(args);
      const project = store.create(input);
      return { projectId: project.metadata.id, project };
    }
    case 'generate_storyboard': {
      const input = toolSchemas.generate_storyboard.parse(args);
      const result = await runProductionPipeline(input);
      store.save(result.project);
      return {
        projectId: result.project.metadata.id,
        storyboard: result.project.storyboard,
        qc: result.qc,
        iterations: result.iterations,
      };
    }
    case 'create_scene': {
      const input = toolSchemas.create_scene.parse(args);
      const project = requireProject(input.projectId);
      const scene = {
        id: `scene_${Date.now().toString(36)}`,
        title: input.title,
        description: '',
        duration: input.duration,
        environment: input.environment as ProjectDocument['scenes'][number]['environment'],
        backgroundColor: '#87ceeb',
        characters: [],
        props: [],
        camera: {
          type: 'perspective' as const,
          position: { x: 8, y: 6, z: 12 },
          lookAt: { x: 0, y: 1, z: 0 },
          fov: 45,
          near: 0.1,
          far: 500,
          keyframes: [],
        },
        lighting: {
          ambient: { color: '#88aacc', intensity: 0.5 },
          lights: [],
          shadows: true,
        },
        transitionIn: 'cut' as const,
        transitionOut: 'cut' as const,
        audioTrackIds: [],
        subtitleIds: [],
      };
      project.scenes.push(scene);
      store.save(project);
      return { scene };
    }
    case 'add_character': {
      const input = toolSchemas.add_character.parse(args);
      const project = requireProject(input.projectId);
      const scene = project.scenes.find((s) => s.id === input.sceneId);
      if (!scene) throw new Error('Scene not found');
      const character = {
        id: `char_${Date.now().toString(36)}`,
        kind: input.kind as ProjectDocument['scenes'][number]['characters'][number]['kind'],
        name: input.name,
        appearance: {
          primaryColor: '#808080',
          secondaryColor: '#ffffff',
          accentColor: '#333333',
          eyeColor: '#222222',
          scale: 1,
        },
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        expression: 'neutral' as const,
        action: 'idle' as const,
        actionStart: 0,
        actionDuration: 2,
      };
      scene.characters.push(character);
      store.save(project);
      return { character };
    }
    case 'update_character': {
      const input = toolSchemas.update_character.parse(args);
      const project = requireProject(input.projectId);
      const scene = project.scenes.find((s) => s.id === input.sceneId);
      const character = scene?.characters.find((c) => c.id === input.characterId);
      if (!character) throw new Error('Character not found');
      if (input.action) character.action = input.action as typeof character.action;
      if (input.expression) character.expression = input.expression as typeof character.expression;
      store.save(project);
      return { character };
    }
    case 'configure_animation': {
      const input = toolSchemas.configure_animation.parse(args);
      const project = requireProject(input.projectId);
      if (input.fps) project.timeline.fps = input.fps;
      store.save(project);
      return { timeline: project.timeline };
    }
    case 'configure_camera': {
      const input = toolSchemas.configure_camera.parse(args);
      const project = requireProject(input.projectId);
      const scene = project.scenes.find((s) => s.id === input.sceneId);
      if (!scene) throw new Error('Scene not found');
      if (input.fov) scene.camera.fov = input.fov;
      store.save(project);
      return { camera: scene.camera };
    }
    case 'configure_lighting': {
      const input = toolSchemas.configure_lighting.parse(args);
      const project = requireProject(input.projectId);
      const scene = project.scenes.find((s) => s.id === input.sceneId);
      if (!scene) throw new Error('Scene not found');
      if (input.ambientIntensity !== undefined) {
        scene.lighting.ambient.intensity = input.ambientIntensity;
      }
      store.save(project);
      return { lighting: scene.lighting };
    }
    case 'preview_scene': {
      const input = toolSchemas.preview_scene.parse(args);
      const project = requireProject(input.projectId);
      const scene = project.scenes.find((s) => s.id === input.sceneId);
      if (!scene) throw new Error('Scene not found');
      const qc = runQualityChecks({ ...project, scenes: [scene] });
      return {
        sceneId: scene.id,
        duration: scene.duration,
        characterCount: scene.characters.length,
        qc,
      };
    }
    case 'render_scene':
    case 'render_animation': {
      const input =
        name === 'render_scene'
          ? toolSchemas.render_scene.parse(args)
          : toolSchemas.render_animation.parse(args);
      const project = requireProject(input.projectId);
      const config = RenderConfigSchema.parse({
        preset: input.preset,
        format: 'format' in input ? input.format : 'mp4',
        outputDir: 'render-output',
      });
      const dims = resolveDimensions(config);
      const outDir = resolveWorkspacePath('render-output', project.metadata.id);
      await ensureDir(outDir);
      // MCP does not shell out arbitrarily — returns a render plan for the local renderer CLI.
      return {
        status: 'planned',
        message:
          'Render plan ready. Run the local renderer CLI to capture frames and encode video.',
        command: `pnpm render -- --project ${project.metadata.id} --preset ${input.preset} --out ${outDir}`,
        dimensions: dims,
        duration: project.timeline.duration,
        sceneCount: project.scenes.length,
      };
    }
    case 'export_project': {
      const input = toolSchemas.export_project.parse(args);
      const archive = store.exportArchive(input.projectId);
      const outPath = resolveWorkspacePath('exports', input.filename);
      await ensureDir(resolveWorkspacePath('exports'));
      await fs.writeFile(outPath, JSON.stringify(archive, null, 2), 'utf8');
      return { path: outPath, projectId: input.projectId };
    }
    case 'inspect_render': {
      const input = toolSchemas.inspect_render.parse(args);
      const dir = resolveWorkspacePath(input.outputDir);
      const entries = await fs.readdir(dir).catch(() => []);
      const frames = entries.filter((e) => e.endsWith('.png')).sort();
      const videos = entries.filter((e) => e.endsWith('.mp4') || e.endsWith('.webm'));
      return {
        frameCount: frames.length,
        videos,
        sampleFrames: frames.slice(0, 5),
      };
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

export { store, serializeProject, parseProjectJson, storyboardToProject, DeterministicMockDirector };
