import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import * as h from './handlers.js';
import { runTool } from './result.js';

const Preset = z.enum(['preview', 'standard', 'fullHd', 'ultraHd', 'high']);
const Profile = z.enum(['preview', 'standard', 'high', 'ultra']);
const Priority = z.enum(['low', 'normal', 'high', 'urgent']);
const Format = z.enum(['mp4', 'webm', 'pngSequence']);

export function registerTools(server: McpServer): void {
  server.registerTool(
    'cartoon_create_project',
    {
      description: 'Create a new Cartoon Animator Pro project',
      inputSchema: {
        name: z.string().min(1),
        prompt: z.string().optional(),
        style: z.string().optional(),
        idempotencyKey: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_create_project', () => h.cartoonCreateProject(args)),
  );

  server.registerTool(
    'cartoon_list_projects',
    { description: 'List projects in the workspace', inputSchema: {} },
    async () => runTool('cartoon_list_projects', () => h.cartoonListProjects()),
  );

  server.registerTool(
    'cartoon_get_project',
    {
      description: 'Get a project by ID',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_get_project', () => h.cartoonGetProject(args)),
  );

  server.registerTool(
    'cartoon_update_project',
    {
      description: 'Update project metadata',
      inputSchema: {
        projectId: z.string().min(1),
        name: z.string().optional(),
        prompt: z.string().optional(),
        style: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_update_project', () => h.cartoonUpdateProject(args)),
  );

  server.registerTool(
    'cartoon_duplicate_project',
    {
      description: 'Duplicate a project',
      inputSchema: {
        projectId: z.string().min(1),
        name: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_duplicate_project', () => h.cartoonDuplicateProject(args)),
  );

  server.registerTool(
    'cartoon_delete_project',
    {
      description: 'Delete a project',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_delete_project', () => h.cartoonDeleteProject(args)),
  );

  server.registerTool(
    'cartoon_export_project',
    {
      description: 'Export a project archive JSON into the workspace',
      inputSchema: {
        projectId: z.string().min(1),
        filename: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_export_project', () => h.cartoonExportProject(args)),
  );

  server.registerTool(
    'cartoon_import_project',
    {
      description: 'Import a project archive',
      inputSchema: { archive: z.unknown() },
    },
    async (args) => runTool('cartoon_import_project', () => h.cartoonImportProject(args)),
  );

  server.registerTool(
    'cartoon_generate_storyboard',
    {
      description: 'Generate a storyboard (and optionally attach to a project)',
      inputSchema: {
        prompt: z.string().min(1),
        title: z.string().optional(),
        style: z.string().optional(),
        projectId: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_generate_storyboard', () => h.cartoonGenerateStoryboard(args)),
  );

  server.registerTool(
    'cartoon_get_storyboard',
    {
      description: 'Get the storyboard for a project',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_get_storyboard', () => h.cartoonGetStoryboard(args)),
  );

  server.registerTool(
    'cartoon_update_storyboard',
    {
      description: 'Replace the storyboard document on a project',
      inputSchema: {
        projectId: z.string().min(1),
        storyboard: z.unknown(),
      },
    },
    async (args) => runTool('cartoon_update_storyboard', () => h.cartoonUpdateStoryboard(args)),
  );

  server.registerTool(
    'cartoon_validate_storyboard',
    {
      description: 'Validate storyboard schema and run quality checks',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_validate_storyboard', () => h.cartoonValidateStoryboard(args)),
  );

  server.registerTool(
    'cartoon_create_scene',
    {
      description: 'Create a scene in a project',
      inputSchema: {
        projectId: z.string().min(1),
        title: z.string().min(1),
        duration: z.number().positive().optional(),
        environment: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_create_scene', () => h.cartoonCreateScene(args)),
  );

  server.registerTool(
    'cartoon_update_scene',
    {
      description: 'Update scene properties',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        title: z.string().optional(),
        duration: z.number().positive().optional(),
        environment: z.string().optional(),
        backgroundColor: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_update_scene', () => h.cartoonUpdateScene(args)),
  );

  server.registerTool(
    'cartoon_delete_scene',
    {
      description: 'Delete a scene',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
      },
    },
    async (args) => runTool('cartoon_delete_scene', () => h.cartoonDeleteScene(args)),
  );

  server.registerTool(
    'cartoon_duplicate_scene',
    {
      description: 'Duplicate a scene',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
      },
    },
    async (args) => runTool('cartoon_duplicate_scene', () => h.cartoonDuplicateScene(args)),
  );

  server.registerTool(
    'cartoon_reorder_scenes',
    {
      description: 'Reorder scenes by ID list',
      inputSchema: {
        projectId: z.string().min(1),
        sceneIds: z.array(z.string().min(1)).min(1),
      },
    },
    async (args) => runTool('cartoon_reorder_scenes', () => h.cartoonReorderScenes(args)),
  );

  server.registerTool(
    'cartoon_preview_scene',
    {
      description: 'Validate and summarize a scene for preview',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
      },
    },
    async (args) => runTool('cartoon_preview_scene', () => h.cartoonPreviewScene(args)),
  );

  server.registerTool(
    'cartoon_list_characters',
    {
      description: 'List character library or project/scene instances',
      inputSchema: {
        projectId: z.string().optional(),
        sceneId: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_list_characters', () => h.cartoonListCharacters(args)),
  );

  server.registerTool(
    'cartoon_add_character',
    {
      description: 'Add a procedural character to a scene',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        kind: z.string().min(1),
        name: z.string().min(1),
      },
    },
    async (args) => runTool('cartoon_add_character', () => h.cartoonAddCharacter(args)),
  );

  server.registerTool(
    'cartoon_update_character',
    {
      description: 'Update character name, action, or expression',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        characterId: z.string().min(1),
        name: z.string().optional(),
        action: z.string().optional(),
        expression: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_update_character', () => h.cartoonUpdateCharacter(args)),
  );

  server.registerTool(
    'cartoon_remove_character',
    {
      description: 'Remove a character from a scene',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        characterId: z.string().min(1),
      },
    },
    async (args) => runTool('cartoon_remove_character', () => h.cartoonRemoveCharacter(args)),
  );

  server.registerTool(
    'cartoon_configure_character',
    {
      description: 'Configure character transform',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        characterId: z.string().min(1),
        position: z.object({ x: z.number(), y: z.number(), z: z.number() }).optional(),
        rotation: z.object({ x: z.number(), y: z.number(), z: z.number() }).optional(),
        scale: z.number().positive().optional(),
      },
    },
    async (args) => runTool('cartoon_configure_character', () => h.cartoonConfigureCharacter(args)),
  );

  server.registerTool(
    'cartoon_set_character_expression',
    {
      description: 'Set character facial expression',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        characterId: z.string().min(1),
        expression: z.string().min(1),
      },
    },
    async (args) =>
      runTool('cartoon_set_character_expression', () => h.cartoonSetCharacterExpression(args)),
  );

  server.registerTool(
    'cartoon_set_character_action',
    {
      description: 'Set character action and timing',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        characterId: z.string().min(1),
        action: z.string().min(1),
        actionStart: z.number().optional(),
        actionDuration: z.number().optional(),
      },
    },
    async (args) =>
      runTool('cartoon_set_character_action', () => h.cartoonSetCharacterAction(args)),
  );

  server.registerTool(
    'cartoon_add_animation',
    {
      description: 'Add an animation track to the timeline',
      inputSchema: {
        projectId: z.string().min(1),
        targetId: z.string().min(1),
        name: z.string().min(1),
        kind: z.enum(['character', 'camera', 'prop', 'audio', 'subtitle', 'light']).optional(),
      },
    },
    async (args) => runTool('cartoon_add_animation', () => h.cartoonAddAnimation(args)),
  );

  server.registerTool(
    'cartoon_update_animation',
    {
      description: 'Update animation track metadata',
      inputSchema: {
        projectId: z.string().min(1),
        trackId: z.string().min(1),
        muted: z.boolean().optional(),
        locked: z.boolean().optional(),
        name: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_update_animation', () => h.cartoonUpdateAnimation(args)),
  );

  server.registerTool(
    'cartoon_configure_keyframes',
    {
      description: 'Replace keyframes on an animation track',
      inputSchema: {
        projectId: z.string().min(1),
        trackId: z.string().min(1),
        keyframes: z.array(
          z.object({
            time: z.number(),
            property: z.enum([
              'position',
              'rotation',
              'scale',
              'opacity',
              'fov',
              'intensity',
              'custom',
            ]),
            value: z.union([
              z.number(),
              z.string(),
              z.object({ x: z.number(), y: z.number(), z: z.number() }),
            ]),
            easing: z.string().optional(),
          }),
        ),
      },
    },
    async (args) => runTool('cartoon_configure_keyframes', () => h.cartoonConfigureKeyframes(args)),
  );

  server.registerTool(
    'cartoon_configure_camera',
    {
      description: 'Configure scene camera',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        fov: z.number().positive().optional(),
        position: z.object({ x: z.number(), y: z.number(), z: z.number() }).optional(),
        lookAt: z.object({ x: z.number(), y: z.number(), z: z.number() }).optional(),
      },
    },
    async (args) => runTool('cartoon_configure_camera', () => h.cartoonConfigureCamera(args)),
  );

  server.registerTool(
    'cartoon_configure_lighting',
    {
      description: 'Configure scene lighting',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        ambientIntensity: z.number().nonnegative().optional(),
        ambientColor: z.string().optional(),
        shadows: z.boolean().optional(),
      },
    },
    async (args) => runTool('cartoon_configure_lighting', () => h.cartoonConfigureLighting(args)),
  );

  server.registerTool(
    'cartoon_configure_environment',
    {
      description: 'Configure scene environment',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        environment: z.string().min(1),
        backgroundColor: z.string().optional(),
      },
    },
    async (args) =>
      runTool('cartoon_configure_environment', () => h.cartoonConfigureEnvironment(args)),
  );

  server.registerTool(
    'cartoon_create_render_job',
    {
      description: 'Queue a render job (non-blocking; poll with cartoon_get_render_job)',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().optional(),
        preset: Preset.optional(),
        format: Format.optional(),
        maxSeconds: z.number().positive().optional(),
        idempotencyKey: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_create_render_job', () => h.cartoonCreateRenderJob(args)),
  );

  server.registerTool(
    'cartoon_get_render_job',
    {
      description: 'Get render job status and output metadata',
      inputSchema: { jobId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_get_render_job', () => h.cartoonGetRenderJob(args)),
  );

  server.registerTool(
    'cartoon_list_render_jobs',
    {
      description: 'List recent render jobs',
      inputSchema: { limit: z.number().int().positive().optional() },
    },
    async (args) => runTool('cartoon_list_render_jobs', () => h.cartoonListRenderJobs(args)),
  );

  server.registerTool(
    'cartoon_cancel_render_job',
    {
      description: 'Cancel a render job',
      inputSchema: { jobId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_cancel_render_job', () => h.cartoonCancelRenderJob(args)),
  );

  server.registerTool(
    'cartoon_render_scene',
    {
      description: 'Queue a scene render job',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        preset: Preset.optional(),
        idempotencyKey: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_render_scene', () => h.cartoonRenderScene(args)),
  );

  server.registerTool(
    'cartoon_render_film',
    {
      description: 'Queue a full-film render job',
      inputSchema: {
        projectId: z.string().min(1),
        preset: Preset.optional(),
        format: Format.optional(),
        maxSeconds: z.number().positive().optional(),
        idempotencyKey: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_render_film', () => h.cartoonRenderFilm(args)),
  );

  server.registerTool(
    'cartoon_inspect_render',
    {
      description: 'Inspect a render job or output directory',
      inputSchema: {
        jobId: z.string().optional(),
        outputDir: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_inspect_render', () => h.cartoonInspectRender(args)),
  );

  server.registerTool(
    'cartoon_add_audio_track',
    {
      description: 'Add a procedural audio clip',
      inputSchema: {
        projectId: z.string().min(1),
        name: z.string().min(1),
        kind: z.enum(['music', 'sfx', 'voice', 'ambiance']),
        duration: z.number().positive(),
        start: z.number().optional(),
        proceduralType: z
          .enum([
            'beep',
            'whoosh',
            'splash',
            'laugh',
            'thud',
            'birds',
            'water',
            'wind',
            'rain',
            'footsteps',
            'applause',
            'impact',
            'door',
            'bounce',
          ])
          .optional(),
        sceneId: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_add_audio_track', () => h.cartoonAddAudioTrack(args)),
  );

  server.registerTool(
    'cartoon_update_audio_track',
    {
      description: 'Update an audio clip',
      inputSchema: {
        projectId: z.string().min(1),
        clipId: z.string().min(1),
        volume: z.number().optional(),
        start: z.number().optional(),
        duration: z.number().optional(),
      },
    },
    async (args) => runTool('cartoon_update_audio_track', () => h.cartoonUpdateAudioTrack(args)),
  );

  server.registerTool(
    'cartoon_add_subtitles',
    {
      description: 'Add a subtitle cue',
      inputSchema: {
        projectId: z.string().min(1),
        text: z.string().min(1),
        start: z.number(),
        end: z.number(),
        sceneId: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_add_subtitles', () => h.cartoonAddSubtitles(args)),
  );

  server.registerTool(
    'cartoon_configure_audio',
    {
      description: 'Configure master audio settings',
      inputSchema: {
        projectId: z.string().min(1),
        masterVolume: z.number().optional(),
      },
    },
    async (args) => runTool('cartoon_configure_audio', () => h.cartoonConfigureAudio(args)),
  );

  server.registerTool(
    'cartoon_export_video',
    {
      description: 'Queue an MP4 export render job',
      inputSchema: {
        projectId: z.string().min(1),
        preset: Preset.optional(),
        idempotencyKey: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_export_video', () => h.cartoonExportVideo(args)),
  );

  server.registerTool(
    'cartoon_export_frames',
    {
      description: 'Queue a PNG sequence export job',
      inputSchema: {
        projectId: z.string().min(1),
        preset: Preset.optional(),
        maxSeconds: z.number().positive().optional(),
      },
    },
    async (args) => runTool('cartoon_export_frames', () => h.cartoonExportFrames(args)),
  );

  server.registerTool(
    'cartoon_export_assets',
    {
      description: 'Export project archive assets JSON',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_export_assets', () => h.cartoonExportAssets(args)),
  );

  server.registerTool(
    'cartoon_character_create',
    {
      description: 'Create a library character from kind, preset, or NL prompt',
      inputSchema: {
        name: z.string().optional(),
        kind: z.string().optional(),
        presetId: z.string().optional(),
        prompt: z.string().optional(),
        description: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_character_create', () => h.cartoonCharacterCreate(args)),
  );

  server.registerTool(
    'cartoon_character_list',
    {
      description: 'List library characters and presets',
      inputSchema: {
        query: z.string().optional(),
        kind: z.string().optional(),
        tag: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_character_list', () => h.cartoonCharacterList(args)),
  );

  server.registerTool(
    'cartoon_character_get',
    {
      description: 'Get a library character by ID',
      inputSchema: { characterId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_character_get', () => h.cartoonCharacterGet(args)),
  );

  server.registerTool(
    'cartoon_character_update',
    {
      description: 'Update library character metadata',
      inputSchema: {
        characterId: z.string().min(1),
        name: z.string().optional(),
        description: z.string().optional(),
        tags: z.array(z.string()).optional(),
        defaultAction: z.string().optional(),
        defaultExpression: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_character_update', () => h.cartoonCharacterUpdate(args)),
  );

  server.registerTool(
    'cartoon_character_duplicate',
    {
      description: 'Duplicate a library character',
      inputSchema: {
        characterId: z.string().min(1),
        name: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_character_duplicate', () => h.cartoonCharacterDuplicate(args)),
  );

  server.registerTool(
    'cartoon_character_delete',
    {
      description: 'Delete a library character',
      inputSchema: { characterId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_character_delete', () => h.cartoonCharacterDelete(args)),
  );

  server.registerTool(
    'cartoon_character_customize',
    {
      description: 'Customize library character appearance colors/scale/proportions',
      inputSchema: {
        characterId: z.string().min(1),
        primaryColor: z.string().optional(),
        secondaryColor: z.string().optional(),
        accentColor: z.string().optional(),
        eyeColor: z.string().optional(),
        hairColor: z.string().optional(),
        scale: z.number().positive().optional(),
        proportions: z
          .object({
            height: z.number().optional(),
            headSize: z.number().optional(),
            bodyWidth: z.number().optional(),
            armLength: z.number().optional(),
            legLength: z.number().optional(),
            eyeSize: z.number().optional(),
            earSize: z.number().optional(),
            tailSize: z.number().optional(),
          })
          .optional(),
      },
    },
    async (args) => runTool('cartoon_character_customize', () => h.cartoonCharacterCustomize(args)),
  );

  server.registerTool(
    'cartoon_character_set_expression',
    {
      description: 'Set library character default expression',
      inputSchema: {
        characterId: z.string().min(1),
        expression: z.string().min(1),
      },
    },
    async (args) =>
      runTool('cartoon_character_set_expression', () => h.cartoonCharacterSetExpression(args)),
  );

  server.registerTool(
    'cartoon_character_set_proportions',
    {
      description: 'Set library character proportions',
      inputSchema: {
        characterId: z.string().min(1),
        proportions: z.object({
          height: z.number().optional(),
          headSize: z.number().optional(),
          bodyWidth: z.number().optional(),
          armLength: z.number().optional(),
          legLength: z.number().optional(),
          eyeSize: z.number().optional(),
          earSize: z.number().optional(),
          tailSize: z.number().optional(),
        }),
      },
    },
    async (args) =>
      runTool('cartoon_character_set_proportions', () => h.cartoonCharacterSetProportions(args)),
  );

  server.registerTool(
    'cartoon_character_import',
    {
      description: 'Import a character archive JSON into the library',
      inputSchema: { archive: z.unknown() },
    },
    async (args) => runTool('cartoon_character_import', () => h.cartoonCharacterImport(args)),
  );

  server.registerTool(
    'cartoon_character_export',
    {
      description: 'Export library character as JSON or GLB into workspace exports/',
      inputSchema: {
        characterId: z.string().min(1),
        format: z.enum(['json', 'glb']).optional(),
        filename: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_character_export', () => h.cartoonCharacterExport(args)),
  );

  server.registerTool(
    'cartoon_character_preview',
    {
      description: 'Preview metadata and supported clips for a library character',
      inputSchema: { characterId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_character_preview', () => h.cartoonCharacterPreview(args)),
  );

  server.registerTool(
    'cartoon_character_assign_animation',
    {
      description: 'Assign a reusable animation clip as the character default action',
      inputSchema: {
        characterId: z.string().min(1),
        animationId: z.string().min(1),
      },
    },
    async (args) =>
      runTool('cartoon_character_assign_animation', () => h.cartoonCharacterAssignAnimation(args)),
  );

  server.registerTool(
    'cartoon_character_list_animations',
    {
      description: 'List animation clips (optionally filtered by kind)',
      inputSchema: { kind: z.string().optional() },
    },
    async (args) =>
      runTool('cartoon_character_list_animations', () => h.cartoonCharacterListAnimations(args)),
  );

  server.registerTool(
    'cartoon_character_get_animation',
    {
      description: 'Get an animation clip definition',
      inputSchema: { animationId: z.string().min(1) },
    },
    async (args) =>
      runTool('cartoon_character_get_animation', () => h.cartoonCharacterGetAnimation(args)),
  );

  server.registerTool(
    'cartoon_character_add_to_scene',
    {
      description: 'Instance a library character into a project scene (stable libraryCharacterId)',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        characterId: z.string().min(1),
      },
    },
    async (args) =>
      runTool('cartoon_character_add_to_scene', () => h.cartoonCharacterAddToScene(args)),
  );

  // —— P003 Film Director ——
  server.registerTool(
    'cartoon_film_create',
    {
      description: 'Create a film project from a natural-language story (deterministic director)',
      inputSchema: {
        prompt: z.string().min(1),
        title: z.string().optional(),
        genre: z.string().optional(),
        targetDuration: z.number().positive().optional(),
        templateId: z.string().optional(),
        style: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_film_create', () => h.cartoonFilmCreate(args)),
  );
  server.registerTool(
    'cartoon_film_get',
    {
      description: 'Get a film project with continuity report',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_film_get', () => h.cartoonFilmGet(args)),
  );
  server.registerTool(
    'cartoon_film_list',
    { description: 'List film-director projects', inputSchema: {} },
    async () => runTool('cartoon_film_list', () => h.cartoonFilmList()),
  );
  server.registerTool(
    'cartoon_film_update',
    {
      description: 'Update film metadata',
      inputSchema: {
        projectId: z.string().min(1),
        title: z.string().optional(),
        description: z.string().optional(),
        genre: z.string().optional(),
        targetDuration: z.number().positive().optional(),
      },
    },
    async (args) => runTool('cartoon_film_update', () => h.cartoonFilmUpdate(args)),
  );
  server.registerTool(
    'cartoon_film_delete',
    {
      description: 'Delete a film project',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_film_delete', () => h.cartoonFilmDelete(args)),
  );
  server.registerTool(
    'cartoon_film_generate_storyboard',
    {
      description: 'Generate or regenerate a cinematic storyboard for a film',
      inputSchema: {
        prompt: z.string().min(1),
        projectId: z.string().optional(),
        title: z.string().optional(),
        genre: z.string().optional(),
        targetDuration: z.number().positive().optional(),
        templateId: z.string().optional(),
      },
    },
    async (args) =>
      runTool('cartoon_film_generate_storyboard', () => h.cartoonFilmGenerateStoryboard(args)),
  );
  server.registerTool(
    'cartoon_film_get_storyboard',
    {
      description: 'Get storyboard for a film project',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_film_get_storyboard', () => h.cartoonFilmGetStoryboard(args)),
  );
  server.registerTool(
    'cartoon_film_add_scene',
    {
      description: 'Add a scene to a film',
      inputSchema: {
        projectId: z.string().min(1),
        title: z.string().min(1),
        duration: z.number().positive().optional(),
        environment: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_film_add_scene', () => h.cartoonFilmAddScene(args)),
  );
  server.registerTool(
    'cartoon_film_update_scene',
    {
      description: 'Update film scene properties',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        title: z.string().optional(),
        description: z.string().optional(),
        duration: z.number().positive().optional(),
        environment: z.string().optional(),
        transitionOut: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_film_update_scene', () => h.cartoonFilmUpdateScene(args)),
  );
  server.registerTool(
    'cartoon_film_delete_scene',
    {
      description: 'Delete a scene from a film',
      inputSchema: { projectId: z.string().min(1), sceneId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_film_delete_scene', () => h.cartoonFilmDeleteScene(args)),
  );
  server.registerTool(
    'cartoon_film_reorder_scenes',
    {
      description: 'Reorder film scenes',
      inputSchema: {
        projectId: z.string().min(1),
        sceneIds: z.array(z.string().min(1)).min(1),
      },
    },
    async (args) => runTool('cartoon_film_reorder_scenes', () => h.cartoonFilmReorderScenes(args)),
  );
  server.registerTool(
    'cartoon_film_add_shot',
    {
      description: 'Add a cinematic shot to a scene',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        name: z.string().optional(),
        shotType: z.string().optional(),
        movement: z.string().optional(),
        start: z.number().nonnegative().optional(),
        duration: z.number().positive().optional(),
      },
    },
    async (args) => runTool('cartoon_film_add_shot', () => h.cartoonFilmAddShot(args)),
  );
  server.registerTool(
    'cartoon_film_update_shot',
    {
      description: 'Update a shot',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        shotId: z.string().min(1),
        name: z.string().optional(),
        description: z.string().optional(),
        shotType: z.string().optional(),
        movement: z.string().optional(),
        start: z.number().nonnegative().optional(),
        duration: z.number().positive().optional(),
      },
    },
    async (args) => runTool('cartoon_film_update_shot', () => h.cartoonFilmUpdateShot(args)),
  );
  server.registerTool(
    'cartoon_film_reorder_shots',
    {
      description: 'Reorder shots in a scene',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        shotIds: z.array(z.string().min(1)).min(1),
      },
    },
    async (args) => runTool('cartoon_film_reorder_shots', () => h.cartoonFilmReorderShots(args)),
  );
  server.registerTool(
    'cartoon_film_set_camera',
    {
      description: 'Set camera shot type/movement/focus on a shot',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        shotId: z.string().min(1),
        shotType: z.string().optional(),
        movement: z.string().optional(),
        characterFocusId: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_film_set_camera', () => h.cartoonFilmSetCamera(args)),
  );
  server.registerTool(
    'cartoon_film_set_transition',
    {
      description: 'Configure scene entry/exit transition (included in render overlay)',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().min(1),
        side: z.enum(['in', 'out']),
        type: z.string().min(1),
        duration: z.number().nonnegative().optional(),
      },
    },
    async (args) => runTool('cartoon_film_set_transition', () => h.cartoonFilmSetTransition(args)),
  );
  server.registerTool(
    'cartoon_film_validate_continuity',
    {
      description: 'Validate character/environment/shot continuity for a film',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) =>
      runTool('cartoon_film_validate_continuity', () => h.cartoonFilmValidateContinuity(args)),
  );
  server.registerTool(
    'cartoon_film_preview',
    {
      description: 'Return film preview metadata (timing, scenes, continuity)',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_film_preview', () => h.cartoonFilmPreview(args)),
  );
  server.registerTool(
    'cartoon_film_render',
    {
      description: 'Queue a render job for the full film or a single scene',
      inputSchema: {
        projectId: z.string().min(1),
        preset: Preset.optional(),
        format: Format.optional(),
        sceneId: z.string().optional(),
        idempotencyKey: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_film_render', () => h.cartoonFilmRender(args)),
  );

  // —— P004 Audio / Dialogue ——

  server.registerTool(
    'cartoon_audio_asset_import',
    {
      description: 'Import a user-owned audio file into the workspace sandbox',
      inputSchema: {
        projectId: z.string().min(1),
        filename: z.string().min(1),
        mimeType: z.string().min(1),
        base64Data: z.string().min(1),
        kind: z.enum(['dialogue', 'music', 'sfx', 'ambiance', 'narration', 'other']).optional(),
        name: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_audio_asset_import', () => h.cartoonAudioAssetImport(args)),
  );
  server.registerTool(
    'cartoon_audio_asset_list',
    {
      description: 'List audio assets for a project',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_audio_asset_list', () => h.cartoonAudioAssetList(args)),
  );
  server.registerTool(
    'cartoon_audio_asset_get',
    {
      description: 'Get one audio asset',
      inputSchema: { projectId: z.string().min(1), assetId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_audio_asset_get', () => h.cartoonAudioAssetGet(args)),
  );
  server.registerTool(
    'cartoon_audio_asset_delete',
    {
      description: 'Delete an audio asset from the project and sandbox',
      inputSchema: { projectId: z.string().min(1), assetId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_audio_asset_delete', () => h.cartoonAudioAssetDelete(args)),
  );
  server.registerTool(
    'cartoon_voice_profile_create',
    {
      description: 'Create a reusable voice profile (no real-person impersonation)',
      inputSchema: {
        projectId: z.string().min(1),
        name: z.string().min(1),
        description: z.string().optional(),
        characterId: z.string().optional(),
        language: z.string().optional(),
        provider: z.enum(['espeak', 'browser', 'external', 'recording']).optional(),
        voiceId: z.string().optional(),
        pitch: z.number().optional(),
        speed: z.number().optional(),
        volume: z.number().optional(),
        style: z.string().optional(),
        emotion: z.string().optional(),
      },
    },
    async (args) =>
      runTool('cartoon_voice_profile_create', () => h.cartoonVoiceProfileCreate(args)),
  );
  server.registerTool(
    'cartoon_voice_profile_list',
    {
      description: 'List voice profiles',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_voice_profile_list', () => h.cartoonVoiceProfileList(args)),
  );
  server.registerTool(
    'cartoon_voice_profile_update',
    {
      description: 'Update a voice profile',
      inputSchema: {
        projectId: z.string().min(1),
        voiceProfileId: z.string().min(1),
        name: z.string().optional(),
        description: z.string().optional(),
        characterId: z.string().optional(),
        pitch: z.number().optional(),
        speed: z.number().optional(),
        volume: z.number().optional(),
        voiceId: z.string().optional(),
        emotion: z.string().optional(),
        style: z.string().optional(),
      },
    },
    async (args) =>
      runTool('cartoon_voice_profile_update', () => h.cartoonVoiceProfileUpdate(args)),
  );
  server.registerTool(
    'cartoon_dialogue_create',
    {
      description: 'Add a dialogue clip linked to a character / scene',
      inputSchema: {
        projectId: z.string().min(1),
        characterId: z.string().min(1),
        text: z.string().min(1),
        voiceProfileId: z.string().optional(),
        start: z.number().optional(),
        duration: z.number().optional(),
        emotion: z
          .enum([
            'happy',
            'sad',
            'angry',
            'surprised',
            'scared',
            'curious',
            'excited',
            'calm',
            'laughing',
            'neutral',
          ])
          .optional(),
        sceneId: z.string().optional(),
        shotId: z.string().optional(),
        language: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_dialogue_create', () => h.cartoonDialogueCreate(args)),
  );
  server.registerTool(
    'cartoon_dialogue_update',
    {
      description: 'Update dialogue clip timing/text',
      inputSchema: {
        projectId: z.string().min(1),
        dialogueId: z.string().min(1),
        text: z.string().optional(),
        start: z.number().optional(),
        duration: z.number().optional(),
        volume: z.number().optional(),
        playbackRate: z.number().optional(),
        subtitleText: z.string().optional(),
        sceneId: z.string().optional(),
        shotId: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_dialogue_update', () => h.cartoonDialogueUpdate(args)),
  );
  server.registerTool(
    'cartoon_dialogue_delete',
    {
      description: 'Delete a dialogue clip',
      inputSchema: { projectId: z.string().min(1), dialogueId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_dialogue_delete', () => h.cartoonDialogueDelete(args)),
  );
  server.registerTool(
    'cartoon_dialogue_generate_speech',
    {
      description: 'Synthesize real WAV speech with espeak-ng for a dialogue clip',
      inputSchema: { projectId: z.string().min(1), dialogueId: z.string().min(1) },
    },
    async (args) =>
      runTool('cartoon_dialogue_generate_speech', () => h.cartoonDialogueGenerateSpeech(args)),
  );
  server.registerTool(
    'cartoon_dialogue_assign_voice',
    {
      description: 'Assign a voice profile to dialogue',
      inputSchema: {
        projectId: z.string().min(1),
        dialogueId: z.string().min(1),
        voiceProfileId: z.string().min(1),
      },
    },
    async (args) =>
      runTool('cartoon_dialogue_assign_voice', () => h.cartoonDialogueAssignVoice(args)),
  );
  server.registerTool(
    'cartoon_dialogue_generate_lipsync',
    {
      description: 'Generate approximate text-duration lip-sync visemes',
      inputSchema: { projectId: z.string().min(1), dialogueId: z.string().min(1) },
    },
    async (args) =>
      runTool('cartoon_dialogue_generate_lipsync', () => h.cartoonDialogueGenerateLipsync(args)),
  );
  server.registerTool(
    'cartoon_dialogue_set_emotion',
    {
      description: 'Set dialogue facial emotion overlay',
      inputSchema: {
        projectId: z.string().min(1),
        dialogueId: z.string().min(1),
        emotion: z.enum([
          'happy',
          'sad',
          'angry',
          'surprised',
          'scared',
          'curious',
          'excited',
          'calm',
          'laughing',
          'neutral',
        ]),
      },
    },
    async (args) =>
      runTool('cartoon_dialogue_set_emotion', () => h.cartoonDialogueSetEmotion(args)),
  );
  server.registerTool(
    'cartoon_audio_track_create',
    {
      description: 'Create a named audio mixer track',
      inputSchema: {
        projectId: z.string().min(1),
        name: z.string().min(1),
        kind: z.enum(['dialogue', 'narration', 'sfx', 'music', 'ambiance', 'character']),
        characterId: z.string().optional(),
        volume: z.number().optional(),
      },
    },
    async (args) => runTool('cartoon_audio_track_create', () => h.cartoonAudioTrackCreate(args)),
  );
  server.registerTool(
    'cartoon_audio_track_update',
    {
      description: 'Update mixer track mute/solo/volume',
      inputSchema: {
        projectId: z.string().min(1),
        trackId: z.string().min(1),
        volume: z.number().optional(),
        muted: z.boolean().optional(),
        solo: z.boolean().optional(),
        name: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_audio_track_update', () => h.cartoonAudioTrackUpdate(args)),
  );
  server.registerTool(
    'cartoon_audio_mix_preview',
    {
      description: 'Offline mix preview WAV with dialogue ducking',
      inputSchema: {
        projectId: z.string().min(1),
        duration: z.number().optional(),
      },
    },
    async (args) => runTool('cartoon_audio_mix_preview', () => h.cartoonAudioMixPreview(args)),
  );
  server.registerTool(
    'cartoon_subtitle_generate',
    {
      description: 'Generate subtitle cues from dialogue',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_subtitle_generate', () => h.cartoonSubtitleGenerate(args)),
  );
  server.registerTool(
    'cartoon_subtitle_export',
    {
      description: 'Export subtitles as SRT or VTT',
      inputSchema: {
        projectId: z.string().min(1),
        format: z.enum(['srt', 'vtt']),
      },
    },
    async (args) => runTool('cartoon_subtitle_export', () => h.cartoonSubtitleExport(args)),
  );
  server.registerTool(
    'cartoon_film_audio_render',
    {
      description: 'Queue MP4 render with project audio mix and lip-sync visemes',
      inputSchema: {
        projectId: z.string().min(1),
        preset: Preset.optional(),
        idempotencyKey: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_film_audio_render', () => h.cartoonFilmAudioRender(args)),
  );

  // —— P005 Production Rendering ——
  server.registerTool(
    'cartoon_render_submit',
    {
      description: 'Submit a production render job with profile, priority, and audio options',
      inputSchema: {
        projectId: z.string().min(1),
        profileId: Profile.optional(),
        sceneId: z.string().optional(),
        shotId: z.string().optional(),
        format: Format.optional(),
        includeAudio: z.boolean().optional(),
        burnSubtitles: z.boolean().optional(),
        priority: Priority.optional(),
        maxSeconds: z.number().positive().optional(),
        idempotencyKey: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_render_submit', () => h.cartoonRenderSubmit(args)),
  );
  server.registerTool(
    'cartoon_render_list',
    {
      description: 'List render jobs with optional project/status filters',
      inputSchema: {
        limit: z.number().int().positive().optional(),
        projectId: z.string().optional(),
        status: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_render_list', () => h.cartoonRenderList(args)),
  );
  server.registerTool(
    'cartoon_render_get',
    {
      description: 'Get a render job by id',
      inputSchema: { jobId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_render_get', () => h.cartoonRenderGet(args)),
  );
  server.registerTool(
    'cartoon_render_cancel',
    {
      description: 'Cancel a render job',
      inputSchema: { jobId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_render_cancel', () => h.cartoonRenderCancel(args)),
  );
  server.registerTool(
    'cartoon_render_retry',
    {
      description: 'Retry a failed or cancelled render job',
      inputSchema: { jobId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_render_retry', () => h.cartoonRenderRetry(args)),
  );
  server.registerTool(
    'cartoon_render_prioritize',
    {
      description: 'Change priority of a queued render job',
      inputSchema: { jobId: z.string().min(1), priority: Priority },
    },
    async (args) => runTool('cartoon_render_prioritize', () => h.cartoonRenderPrioritize(args)),
  );
  server.registerTool(
    'cartoon_render_profiles',
    {
      description: 'List production render profiles and host limits',
      inputSchema: {},
    },
    async () => runTool('cartoon_render_profiles', () => h.cartoonRenderProfiles()),
  );
  server.registerTool(
    'cartoon_render_validate',
    {
      description: 'Validate a render profile against host resource limits',
      inputSchema: { profileId: Profile },
    },
    async (args) => runTool('cartoon_render_validate', () => h.cartoonRenderValidate(args)),
  );
  server.registerTool(
    'cartoon_render_preview',
    {
      description: 'Queue a short preview-quality render',
      inputSchema: {
        projectId: z.string().min(1),
        sceneId: z.string().optional(),
        idempotencyKey: z.string().optional(),
      },
    },
    async (args) => runTool('cartoon_render_preview', () => h.cartoonRenderPreview(args)),
  );
  server.registerTool(
    'cartoon_render_history',
    {
      description: 'List terminal render jobs (history)',
      inputSchema: {
        projectId: z.string().optional(),
        limit: z.number().int().positive().optional(),
      },
    },
    async (args) => runTool('cartoon_render_history', () => h.cartoonRenderHistory(args)),
  );
  server.registerTool(
    'cartoon_render_artifact_list',
    {
      description: 'List render artifacts',
      inputSchema: {
        projectId: z.string().optional(),
        jobId: z.string().optional(),
        limit: z.number().int().positive().optional(),
      },
    },
    async (args) =>
      runTool('cartoon_render_artifact_list', () => h.cartoonRenderArtifactList(args)),
  );
  server.registerTool(
    'cartoon_render_artifact_get',
    {
      description: 'Get a render artifact by id',
      inputSchema: { artifactId: z.string().min(1) },
    },
    async (args) => runTool('cartoon_render_artifact_get', () => h.cartoonRenderArtifactGet(args)),
  );
  server.registerTool(
    'cartoon_render_worker_status',
    {
      description: 'Local worker registry status (remote workers not implemented)',
      inputSchema: {},
    },
    async () => runTool('cartoon_render_worker_status', () => h.cartoonRenderWorkerStatus()),
  );
  server.registerTool(
    'cartoon_render_system_status',
    {
      description: 'Render queue, concurrency, and worker capacity',
      inputSchema: {},
    },
    async () => runTool('cartoon_render_system_status', () => h.cartoonRenderSystemStatus()),
  );

  // —— P006 Agent Ecosystem ——
  server.registerTool(
    'cartoon_agent_capabilities',
    {
      description: 'Versioned agent capability manifest (tools, workflows, client compatibility)',
      inputSchema: {},
    },
    async () => runTool('cartoon_agent_capabilities', () => h.cartoonAgentCapabilities()),
  );
  server.registerTool(
    'cartoon_agent_workflow_list',
    {
      description: 'List agent workflow templates',
      inputSchema: {},
    },
    async () => runTool('cartoon_agent_workflow_list', () => h.cartoonAgentWorkflowList()),
  );
  server.registerTool(
    'cartoon_agent_workflow_execute',
    {
      description: 'Execute a named agent workflow (composes existing tools; persists run state)',
      inputSchema: {
        workflowId: z.string().min(1),
        inputs: z.record(z.unknown()).optional(),
        idempotencyKey: z.string().optional(),
      },
    },
    async (args) =>
      runTool('cartoon_agent_workflow_execute', () => h.cartoonAgentWorkflowExecute(args)),
  );
  server.registerTool(
    'cartoon_agent_workflow_status',
    {
      description: 'Get persistent agent workflow run status (survives session end)',
      inputSchema: { runId: z.string().min(1) },
    },
    async (args) =>
      runTool('cartoon_agent_workflow_status', () => h.cartoonAgentWorkflowStatus(args)),
  );
  server.registerTool(
    'cartoon_agent_workflow_cancel',
    {
      description: 'Cancel an agent workflow run and associated render job if any',
      inputSchema: { runId: z.string().min(1) },
    },
    async (args) =>
      runTool('cartoon_agent_workflow_cancel', () => h.cartoonAgentWorkflowCancel(args)),
  );
  server.registerTool(
    'cartoon_agent_integration_status',
    {
      description: 'Client integration compatibility and config paths (no secrets)',
      inputSchema: { clientId: z.enum(['cursor', 'claude', 'chatgpt', 'gemini']).optional() },
    },
    async (args) =>
      runTool('cartoon_agent_integration_status', () => h.cartoonAgentIntegrationStatus(args)),
  );
  server.registerTool(
    'cartoon_agent_project_context',
    {
      description: 'Compact project context for agents (no credentials or raw paths)',
      inputSchema: { projectId: z.string().min(1) },
    },
    async (args) =>
      runTool('cartoon_agent_project_context', () => h.cartoonAgentProjectContext(args)),
  );

  // —— P008 Animation Intelligence ——
  server.registerTool(
    'cartoon_animation_list_layers',
    {
      description: 'List animation intelligence layers, IK targets, acting cues, retarget maps',
      inputSchema: {
        projectId: z.string().min(1),
        characterId: z.string().min(1).optional(),
      },
    },
    async (args) =>
      runTool('cartoon_animation_list_layers', () => h.cartoonAnimationListLayers(args)),
  );
  server.registerTool(
    'cartoon_animation_upsert_layer',
    {
      description: 'Create or update an animation intelligence layer on a project character',
      inputSchema: {
        projectId: z.string().min(1),
        layer: z.object({
          id: z.string().min(1).optional(),
          name: z.string().min(1),
          kind: z.enum(['base', 'facial', 'ik', 'retarget', 'acting', 'track']),
          characterId: z.string().min(1),
          enabled: z.boolean().optional(),
          weight: z.number().min(0).max(1).optional(),
          start: z.number().nonnegative().optional(),
          duration: z.number().positive().optional(),
          clipId: z.string().optional(),
          expression: z.string().optional(),
          action: z.string().optional(),
        }),
      },
    },
    async (args) =>
      runTool('cartoon_animation_upsert_layer', () => h.cartoonAnimationUpsertLayer(args)),
  );
  server.registerTool(
    'cartoon_animation_set_ik_target',
    {
      description: 'Set a procedural IK target for a character limb chain',
      inputSchema: {
        projectId: z.string().min(1),
        target: z.object({
          id: z.string().min(1).optional(),
          characterId: z.string().min(1),
          chain: z.enum(['leftArm', 'rightArm', 'leftLeg', 'rightLeg', 'head', 'tail']),
          target: z.object({ x: z.number(), y: z.number(), z: z.number() }),
          enabled: z.boolean().optional(),
          blend: z.number().min(0).max(1).optional(),
          start: z.number().nonnegative().optional(),
          duration: z.number().positive().optional(),
        }),
      },
    },
    async (args) =>
      runTool('cartoon_animation_set_ik_target', () => h.cartoonAnimationSetIkTarget(args)),
  );
  server.registerTool(
    'cartoon_animation_retarget_clip',
    {
      description: 'Create a procedural retarget map between character kinds',
      inputSchema: {
        projectId: z.string().min(1),
        sourceKind: z.string().min(1),
        targetKind: z.string().min(1),
        name: z.string().optional(),
        actionMap: z.record(z.string()).optional(),
      },
    },
    async (args) =>
      runTool('cartoon_animation_retarget_clip', () => h.cartoonAnimationRetargetClip(args)),
  );
  server.registerTool(
    'cartoon_animation_add_acting_cue',
    {
      description: 'Add a timed procedural acting cue (emphasis/gesture/reaction)',
      inputSchema: {
        projectId: z.string().min(1),
        cue: z.object({
          id: z.string().min(1).optional(),
          characterId: z.string().min(1),
          kind: z.enum(['emphasis', 'glance', 'gesture', 'reaction', 'hold']),
          time: z.number().nonnegative(),
          duration: z.number().positive().optional(),
          intensity: z.number().min(0).max(1).optional(),
          expression: z.string().optional(),
          notes: z.string().optional(),
        }),
      },
    },
    async (args) =>
      runTool('cartoon_animation_add_acting_cue', () => h.cartoonAnimationAddActingCue(args)),
  );
  server.registerTool(
    'cartoon_animation_preview',
    {
      description:
        'Preview composed animation intelligence state as JSON (no GPU). Use render tools for frames.',
      inputSchema: {
        projectId: z.string().min(1),
        characterId: z.string().min(1),
        time: z.number().nonnegative().optional(),
        sceneId: z.string().optional(),
      },
    },
    async (args) =>
      runTool('cartoon_animation_preview', () => h.cartoonAnimationPreview(args)),
  );
}

export const TOOL_COUNT = 127;
