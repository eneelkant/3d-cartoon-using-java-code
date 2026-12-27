import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

function userText(text: string) {
  return {
    messages: [
      {
        role: 'user' as const,
        content: { type: 'text' as const, text },
      },
    ],
  };
}

export function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    'cartoon_create_short_film',
    {
      description: 'Plan and produce a short cartoon film from a brief',
      argsSchema: {
        premise: z.string().describe('One-sentence film premise'),
        durationSeconds: z.string().optional().describe('Target duration in seconds'),
      },
    },
    async ({ premise, durationSeconds }) =>
      userText(
        [
          'You are producing a short 3D cartoon film with 3D Cartoon Animator Pro MCP tools.',
          `Premise: ${premise}`,
          `Target duration: ${durationSeconds ?? '20'} seconds.`,
          'Workflow: cartoon_create_project → cartoon_generate_storyboard → refine scenes/characters → cartoon_render_film → poll cartoon_get_render_job until completed → cartoon_export_project.',
          'Return: projectId, scene outline, character list, and final render jobId.',
        ].join('\n'),
      ),
  );

  server.registerPrompt(
    'cartoon_create_kids_animation',
    {
      description: 'Create a kid-friendly animal animation',
      argsSchema: {
        animals: z.string().describe('Comma-separated animal kinds'),
        lesson: z.string().optional().describe('Optional moral or lesson'),
      },
    },
    async ({ animals, lesson }) =>
      userText(
        [
          'Create a cheerful kids animation.',
          `Animals: ${animals}`,
          lesson ? `Lesson: ${lesson}` : 'Keep tone playful and safe.',
          'Use jungle or park environments, exaggerated expressions, short scenes (3–5s), then preview and render preview preset.',
        ].join('\n'),
      ),
  );

  server.registerPrompt(
    'cartoon_create_funny_animal_scene',
    {
      description: 'Create a single funny animal mishap scene',
      argsSchema: {
        animal: z.string(),
        mishap: z.string(),
      },
    },
    async ({ animal, mishap }) =>
      userText(
        `Build one funny scene starring a ${animal} where: ${mishap}. Add characters, set actions/expressions, preview, then render the scene.`,
      ),
  );

  server.registerPrompt(
    'cartoon_create_product_animation',
    {
      description: 'Create a product showcase animation',
      argsSchema: {
        product: z.string(),
        vibe: z.string().optional(),
      },
    },
    async ({ product, vibe }) =>
      userText(
        `Create a stylized product animation for "${product}" with vibe "${vibe ?? 'clean and playful'}". Prefer studio environment, camera moves, and a short render.`,
      ),
  );

  server.registerPrompt(
    'cartoon_create_cinematic_scene',
    {
      description: 'Compose a cinematic single-scene shot',
      argsSchema: {
        setting: z.string(),
        mood: z.string().optional(),
      },
    },
    async ({ setting, mood }) =>
      userText(
        `Compose a cinematic scene in ${setting} with mood ${mood ?? 'dramatic'}. Configure camera FOV/position, lighting, environment, then preview.`,
      ),
  );

  server.registerPrompt(
    'cartoon_create_character_animation',
    {
      description: 'Animate a character through actions',
      argsSchema: {
        kind: z.string(),
        actions: z.string().describe('Comma-separated actions'),
      },
    },
    async ({ kind, actions }) =>
      userText(
        `Add a ${kind} character and animate actions: ${actions}. Use cartoon_set_character_action / expression and timeline keyframes as needed.`,
      ),
  );

  server.registerPrompt(
    'cartoon_create_storyboard',
    {
      description: 'Generate and validate a storyboard from a prompt',
      argsSchema: {
        prompt: z.string(),
        style: z.string().optional(),
      },
    },
    async ({ prompt, style }) =>
      userText(
        `Generate a storyboard for: ${prompt}. Style: ${style ?? 'classicCartoon'}. Then call cartoon_validate_storyboard and summarize QC issues.`,
      ),
  );

  server.registerPrompt(
    'cartoon_review_animation',
    {
      description: 'Review project quality and suggest fixes',
      argsSchema: {
        projectId: z.string(),
      },
    },
    async ({ projectId }) =>
      userText(
        `Review project ${projectId}: load project/storyboard/scenes resources, run preview on each scene, list QC failures, propose concrete tool calls to fix them.`,
      ),
  );

  server.registerPrompt(
    'cartoon_optimize_render',
    {
      description: 'Optimize render settings for host limits',
      argsSchema: {
        projectId: z.string(),
        quality: z.string().optional().describe('preview|standard|high|ultra'),
      },
    },
    async ({ projectId, quality }) =>
      userText(
        [
          `Optimize render settings for project ${projectId}.`,
          `Preferred profile: ${quality ?? 'standard'}.`,
          'Call cartoon_render_profiles and cartoon_render_system_status; refuse ultra/4K when host maxWidth/maxHeight cannot support it.',
          'Use cartoon_render_validate, then cartoon_render_submit with idempotencyKey; poll cartoon_render_get; return ffprobe metadata.',
        ].join('\n'),
      ),
  );

  server.registerPrompt(
    'cartoon_create_character_from_description',
    {
      description: 'Create a library character from a natural-language description',
      argsSchema: {
        description: z.string().describe('Character description'),
        name: z.string().optional(),
      },
    },
    async ({ description, name }) =>
      userText(
        [
          'Use cartoon_character_create with prompt set to the description.',
          `Description: ${description}`,
          name ? `Preferred name: ${name}` : '',
          'Then cartoon_character_customize if needed and cartoon_character_preview.',
        ]
          .filter(Boolean)
          .join('\n'),
      ),
  );

  server.registerPrompt(
    'cartoon_customize_character',
    {
      description: 'Customize an existing library character',
      argsSchema: {
        characterId: z.string(),
        changes: z.string().describe('Desired appearance changes'),
      },
    },
    async ({ characterId, changes }) =>
      userText(
        `Load cartoon_character_get for ${characterId}. Apply changes (${changes}) via cartoon_character_customize / set_proportions / set_expression.`,
      ),
  );

  server.registerPrompt(
    'cartoon_prepare_character_for_film',
    {
      description: 'Prepare a character for multi-scene film consistency',
      argsSchema: {
        characterId: z.string(),
        projectId: z.string(),
      },
    },
    async ({ characterId, projectId }) =>
      userText(
        `Ensure library character ${characterId} is referenced via libraryCharacterId when adding to scenes in project ${projectId}. Use cartoon_character_add_to_scene for each scene; avoid duplicating appearance copies.`,
      ),
  );

  server.registerPrompt(
    'cartoon_create_film_from_story',
    {
      description: 'Create a cartoon film from a natural-language story',
      argsSchema: {
        story: z.string().describe('Full story premise'),
        durationSeconds: z.string().optional(),
      },
    },
    async ({ story, durationSeconds }) =>
      userText(
        [
          'Use cartoon_film_create with the story as prompt.',
          `Story: ${story}`,
          durationSeconds ? `targetDuration: ${durationSeconds}` : '',
          'Then cartoon_film_validate_continuity, cartoon_film_preview, and cartoon_film_render (preview preset).',
        ]
          .filter(Boolean)
          .join('\n'),
      ),
  );

  server.registerPrompt(
    'cartoon_generate_cinematic_storyboard',
    {
      description: 'Generate a cinematic storyboard with shot types and camera moves',
      argsSchema: {
        projectId: z.string().optional(),
        story: z.string(),
      },
    },
    async ({ projectId, story }) =>
      userText(
        `Call cartoon_film_generate_storyboard with prompt="${story}"${projectId ? ` and projectId=${projectId}` : ''}. Prefer adventure or comedy templates. Inspect shots via cartoon://films/{id}/scenes/{sceneId}.`,
      ),
  );

  server.registerPrompt(
    'cartoon_improve_camera_directions',
    {
      description: 'Improve camera directions on an existing film',
      argsSchema: { projectId: z.string(), sceneId: z.string() },
    },
    async ({ projectId, sceneId }) =>
      userText(
        `For project ${projectId} scene ${sceneId}, list shots then use cartoon_film_set_camera / cartoon_film_update_shot to vary establishing, tracking, and close reaction coverage. Avoid jumps between consecutive shots.`,
      ),
  );

  server.registerPrompt(
    'cartoon_review_scene_continuity',
    {
      description: 'Review scene continuity for a film',
      argsSchema: { projectId: z.string() },
    },
    async ({ projectId }) =>
      userText(
        `Run cartoon_film_validate_continuity on ${projectId}. Fix missing libraryCharacterId refs, invalid shot ranges, and transition durations. Re-check until continuity.ok is true.`,
      ),
  );

  server.registerPrompt(
    'cartoon_optimize_film_duration',
    {
      description: 'Optimize film duration toward a target',
      argsSchema: {
        projectId: z.string(),
        targetSeconds: z.string(),
      },
    },
    async ({ projectId, targetSeconds }) =>
      userText(
        `Adjust scene durations in ${projectId} via cartoon_film_update_scene so total ≈ ${targetSeconds}s. Keep shot start+duration within each scene. Update film targetDuration with cartoon_film_update.`,
      ),
  );

  server.registerPrompt(
    'cartoon_prepare_film_for_rendering',
    {
      description: 'Prepare a film for final rendering',
      argsSchema: { projectId: z.string() },
    },
    async ({ projectId }) =>
      userText(
        [
          `Prepare film ${projectId} for final rendering.`,
          '1) cartoon_film_validate_continuity',
          '2) cartoon_film_preview / dialogue + audio mix checks',
          '3) cartoon_render_validate for the chosen profile',
          '4) cartoon_render_submit (or cartoon_render_preview for a short smoke)',
          '5) Poll cartoon_render_get until completed/failed; list artifacts with cartoon_render_artifact_list.',
        ].join('\n'),
      ),
  );

  server.registerPrompt(
    'cartoon_write_character_dialogue',
    {
      description: 'Write and attach character dialogue with voices',
      argsSchema: {
        projectId: z.string(),
        exchange: z.string().describe('Brief dialogue exchange description'),
      },
    },
    async ({ projectId, exchange }) =>
      userText(
        [
          `For project ${projectId}, create dialogue for: ${exchange}`,
          'Use cartoon_voice_profile_list, cartoon_dialogue_create, cartoon_dialogue_assign_voice, cartoon_dialogue_generate_speech (espeak), cartoon_dialogue_generate_lipsync, cartoon_subtitle_generate.',
          'Do not impersonate real people. Label lip-sync as approximate when using text-duration estimates.',
        ].join('\n'),
      ),
  );

  server.registerPrompt(
    'cartoon_assign_voices_and_lipsync',
    {
      description: 'Assign voices and generate lip-sync for existing dialogue',
      argsSchema: { projectId: z.string() },
    },
    async ({ projectId }) =>
      userText(
        `For ${projectId}, list dialogue via cartoon://projects/${projectId}/dialogue, assign fitting cartoon voice profiles, generate espeak speech, then approximate lip-sync for each clip.`,
      ),
  );

  server.registerPrompt(
    'cartoon_mix_film_audio',
    {
      description: 'Mix dialogue, ambience, SFX and music for a film',
      argsSchema: { projectId: z.string() },
    },
    async ({ projectId }) =>
      userText(
        `For ${projectId}: place procedural ambience/SFX with cartoon_add_audio_track, enable ducking via cartoon_configure_audio / mix settings, run cartoon_audio_mix_preview, export subtitles, then cartoon_film_audio_render.`,
      ),
  );

  server.registerPrompt(
    'cartoon_diagnose_failed_render',
    {
      description: 'Diagnose a failed render job',
      argsSchema: { jobId: z.string() },
    },
    async ({ jobId }) =>
      userText(
        [
          `Diagnose failed render job ${jobId}.`,
          'Use cartoon_render_get, cartoon_render_worker_status, and cartoon_render_system_status.',
          'Classify errorClass (validation vs transient). Only cartoon_render_retry when retryable.',
          'Check missing assets, FFmpeg failures, browser crashes, and host dimension limits.',
        ].join('\n'),
      ),
  );

  server.registerPrompt(
    'cartoon_render_selected_scenes',
    {
      description: 'Render selected scenes from a film',
      argsSchema: {
        projectId: z.string(),
        sceneIds: z.string().describe('Comma-separated scene ids'),
        profileId: z.string().optional(),
      },
    },
    async ({ projectId, sceneIds, profileId }) =>
      userText(
        [
          `Render selected scenes for ${projectId}: ${sceneIds}.`,
          `Profile: ${profileId ?? 'preview'}.`,
          'Submit one cartoon_render_submit per sceneId (scene scope). Poll each job; summarize outputs.',
        ].join('\n'),
      ),
  );

  server.registerPrompt(
    'cartoon_generate_production_output',
    {
      description: 'Generate a production-quality film output',
      argsSchema: {
        projectId: z.string(),
        profileId: z.string().optional().describe('standard|high|ultra'),
      },
    },
    async ({ projectId, profileId }) =>
      userText(
        [
          `Produce a production-quality render for ${projectId}.`,
          `Preferred profile: ${profileId ?? 'standard'}.`,
          'Validate continuity and audio, cartoon_render_validate, then cartoon_render_submit with includeAudio=true.',
          'Wait for completion; verify streams via job.outputMeta; list artifacts.',
          'Do not claim ultra/4K succeeded unless host limits allow it.',
        ].join('\n'),
      ),
  );

  server.registerPrompt(
    'cartoon_agent_create_film_workflow',
    {
      description: 'Run the create_film_from_story agent workflow',
      argsSchema: {
        story: z.string(),
        durationSeconds: z.string().optional(),
      },
    },
    async ({ story, durationSeconds }) =>
      userText(
        [
          'Call cartoon_agent_workflow_execute with workflowId=create_film_from_story.',
          `inputs.story=${story}`,
          durationSeconds ? `inputs.durationSeconds=${durationSeconds}` : '',
          'Then poll cartoon_agent_workflow_status until completed/failed/waiting_job.',
          'If waiting_job, poll cartoon_render_get with run.renderJobId.',
        ]
          .filter(Boolean)
          .join('\n'),
      ),
  );

  server.registerPrompt(
    'cartoon_agent_discover_capabilities',
    {
      description: 'Discover product capabilities before acting',
      argsSchema: {},
    },
    async () =>
      userText(
        'Read cartoon://system/capabilities and cartoon://system/integrations. Call cartoon_agent_capabilities and cartoon_agent_workflow_list. Respect client transport limits; do not invent unsupported MCP features.',
      ),
  );

  server.registerPrompt(
    'cartoon_agent_resume_long_job',
    {
      description: 'Resume monitoring a long-running render or workflow',
      argsSchema: {
        runId: z.string().optional(),
        jobId: z.string().optional(),
      },
    },
    async ({ runId, jobId }) =>
      userText(
        [
          runId ? `Poll cartoon_agent_workflow_status runId=${runId}.` : '',
          jobId
            ? `Poll cartoon_render_get jobId=${jobId} or read cartoon://jobs/${jobId}/status.`
            : '',
          'Jobs persist in SQLite across sessions.',
        ]
          .filter(Boolean)
          .join('\n'),
      ),
  );

  server.registerPrompt(
    'cartoon_agent_diagnose_and_retry_render',
    {
      description: 'Diagnose a failed render via agent workflow',
      argsSchema: { jobId: z.string() },
    },
    async ({ jobId }) =>
      userText(
        `Execute workflow diagnose_render_failure with inputs.jobId=${jobId}. Only cartoon_render_retry when diagnosis.retryable is true.`,
      ),
  );
}

export const PROMPT_COUNT = 28;
