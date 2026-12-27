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
      description: 'Choose a safe render preset and queue a job',
      argsSchema: {
        projectId: z.string(),
        quality: z.string().optional().describe('preview|standard|fullHd'),
      },
    },
    async ({ projectId, quality }) =>
      userText(
        [
          `Optimize and render project ${projectId}.`,
          `Preferred quality: ${quality ?? 'preview'}.`,
          'Respect maxSeconds limits, use idempotencyKey, create job, poll until completed/failed, return output metadata from ffprobe validation.',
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
}

export const PROMPT_COUNT = 12;
