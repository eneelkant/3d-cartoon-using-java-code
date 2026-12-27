import type { AgentWorkflowId } from '@cartoon/shared-types';

export interface WorkflowStepTemplate {
  id: string;
  tool: string;
  description: string;
}

export interface WorkflowDefinition {
  id: AgentWorkflowId;
  label: string;
  description: string;
  requiredCapabilities: string[];
  expectedInputs: Record<string, string>;
  stepTemplates: WorkflowStepTemplate[];
  errorHandling: string;
  recovery: string;
  expectedOutputs: string[];
  executable: boolean;
}

const defs: WorkflowDefinition[] = [
  {
    id: 'create_film_from_story',
    label: 'Create cartoon film from story',
    description: 'Create film, storyboard, optional dialogue, validate, submit preview render',
    requiredCapabilities: ['film', 'storyboard', 'render'],
    expectedInputs: { story: 'string', durationSeconds: 'number?', name: 'string?' },
    stepTemplates: [
      { id: 'create', tool: 'cartoon_film_create', description: 'Create film project' },
      {
        id: 'storyboard',
        tool: 'cartoon_film_generate_storyboard',
        description: 'Generate storyboard',
      },
      {
        id: 'continuity',
        tool: 'cartoon_film_validate_continuity',
        description: 'Validate continuity',
      },
      { id: 'render', tool: 'cartoon_render_submit', description: 'Submit preview render' },
    ],
    errorHandling: 'Stop on validation failure; leave partial project persisted',
    recovery: 'Re-run from failed step with same projectId; render uses idempotencyKey',
    expectedOutputs: ['projectId', 'renderJobId', 'continuity'],
    executable: true,
  },
  {
    id: 'create_character_from_description',
    label: 'Create character from description',
    description: 'Library character from NL prompt',
    requiredCapabilities: ['characters'],
    expectedInputs: { description: 'string', name: 'string?' },
    stepTemplates: [
      { id: 'create', tool: 'cartoon_character_create', description: 'Create library character' },
    ],
    errorHandling: 'Surface schema errors',
    recovery: 'Retry with adjusted prompt',
    expectedOutputs: ['characterId'],
    executable: true,
  },
  {
    id: 'create_character_animation',
    label: 'Create character animation',
    description: 'Assign animation clip to a library character',
    requiredCapabilities: ['characters', 'animation'],
    expectedInputs: { characterId: 'string', animationId: 'string' },
    stepTemplates: [
      {
        id: 'assign',
        tool: 'cartoon_character_assign_animation',
        description: 'Assign animation clip',
      },
    ],
    errorHandling: 'Unknown clip → fail',
    recovery: 'List clips via cartoon_character_list_animations',
    expectedOutputs: ['characterId', 'animationId'],
    executable: true,
  },
  {
    id: 'generate_storyboard',
    label: 'Generate storyboard',
    description: 'Storyboard from prompt, attach to project when provided',
    requiredCapabilities: ['storyboard'],
    expectedInputs: { prompt: 'string', projectId: 'string?', title: 'string?' },
    stepTemplates: [
      { id: 'generate', tool: 'cartoon_generate_storyboard', description: 'Generate storyboard' },
    ],
    errorHandling: 'QC failures returned in result',
    recovery: 'Fix via cartoon_update_storyboard',
    expectedOutputs: ['projectId', 'storyboard'],
    executable: true,
  },
  {
    id: 'edit_scene_camera',
    label: 'Edit scene and camera',
    description: 'Update camera on a film scene/shot',
    requiredCapabilities: ['film', 'camera'],
    expectedInputs: { projectId: 'string', sceneId: 'string', shotId: 'string?' },
    stepTemplates: [
      { id: 'camera', tool: 'cartoon_film_set_camera', description: 'Set camera on shot/scene' },
    ],
    errorHandling: 'Missing scene/shot → fail',
    recovery: 'List scenes via film resources',
    expectedOutputs: ['projectId', 'sceneId'],
    executable: true,
  },
  {
    id: 'write_dialogue',
    label: 'Write dialogue',
    description: 'Create dialogue clip for a project character',
    requiredCapabilities: ['audio', 'dialogue'],
    expectedInputs: {
      projectId: 'string',
      text: 'string',
      characterId: 'string?',
      sceneId: 'string?',
    },
    stepTemplates: [
      { id: 'dialogue', tool: 'cartoon_dialogue_create', description: 'Create dialogue' },
    ],
    errorHandling: 'Require projectId + text',
    recovery: 'Retry after ensuring character exists',
    expectedOutputs: ['dialogueId'],
    executable: true,
  },
  {
    id: 'assign_voices',
    label: 'Assign voices',
    description: 'Assign voice profile to dialogue',
    requiredCapabilities: ['audio'],
    expectedInputs: { projectId: 'string', dialogueId: 'string', voiceProfileId: 'string' },
    stepTemplates: [
      { id: 'voice', tool: 'cartoon_dialogue_assign_voice', description: 'Assign voice' },
    ],
    errorHandling: 'Unknown profile → fail',
    recovery: 'cartoon_voice_profile_list',
    expectedOutputs: ['dialogueId', 'voiceProfileId'],
    executable: true,
  },
  {
    id: 'generate_lipsync',
    label: 'Generate lip-sync',
    description:
      'Approximate lip-sync for dialogue (explicitly approximate unless alignment data present)',
    requiredCapabilities: ['audio', 'lipsync'],
    expectedInputs: { projectId: 'string', dialogueId: 'string' },
    stepTemplates: [
      {
        id: 'lipsync',
        tool: 'cartoon_dialogue_generate_lipsync',
        description: 'Generate lip-sync',
      },
    ],
    errorHandling: 'Missing dialogue → fail',
    recovery: 'Regenerate speech first if needed',
    expectedOutputs: ['dialogueId', 'lipSync'],
    executable: true,
  },
  {
    id: 'add_sound_effects',
    label: 'Add sound effects',
    description: 'Add procedural/SFX audio track',
    requiredCapabilities: ['audio'],
    expectedInputs: { projectId: 'string', kind: 'string?', name: 'string?' },
    stepTemplates: [
      { id: 'track', tool: 'cartoon_audio_track_create', description: 'Create SFX track' },
    ],
    errorHandling: 'Invalid project → fail',
    recovery: 'Retry with valid projectId',
    expectedOutputs: ['trackId'],
    executable: true,
  },
  {
    id: 'configure_background_music',
    label: 'Configure background music',
    description: 'Add music track and mix settings',
    requiredCapabilities: ['audio'],
    expectedInputs: { projectId: 'string' },
    stepTemplates: [
      { id: 'music', tool: 'cartoon_audio_track_create', description: 'Create music track' },
      { id: 'mix', tool: 'cartoon_configure_audio', description: 'Configure mix/ducking' },
    ],
    errorHandling: 'Continue if mix update fails after track create',
    recovery: 'cartoon_audio_mix_preview',
    expectedOutputs: ['trackId'],
    executable: true,
  },
  {
    id: 'validate_continuity',
    label: 'Validate continuity',
    description: 'Run film continuity checks',
    requiredCapabilities: ['film'],
    expectedInputs: { projectId: 'string' },
    stepTemplates: [
      {
        id: 'validate',
        tool: 'cartoon_film_validate_continuity',
        description: 'Validate continuity',
      },
    ],
    errorHandling: 'Return issues list without failing hard when ok=false',
    recovery: 'Fix scenes/shots then re-run',
    expectedOutputs: ['continuity'],
    executable: true,
  },
  {
    id: 'submit_render',
    label: 'Submit render',
    description: 'Queue production render job',
    requiredCapabilities: ['render'],
    expectedInputs: {
      projectId: 'string',
      profileId: 'preview|standard|high|ultra?',
      maxSeconds: 'number?',
    },
    stepTemplates: [
      { id: 'submit', tool: 'cartoon_render_submit', description: 'Submit render job' },
    ],
    errorHandling: 'Profile validation errors are permanent',
    recovery: 'cartoon_render_retry for transient failures',
    expectedOutputs: ['renderJobId'],
    executable: true,
  },
  {
    id: 'diagnose_render_failure',
    label: 'Diagnose render failure',
    description: 'Inspect failed job and classify error',
    requiredCapabilities: ['render'],
    expectedInputs: { jobId: 'string' },
    stepTemplates: [
      { id: 'get', tool: 'cartoon_render_get', description: 'Load job' },
      { id: 'system', tool: 'cartoon_render_system_status', description: 'System status' },
    ],
    errorHandling: 'Missing job → fail',
    recovery: 'Retry only when errorClass is transient',
    expectedOutputs: ['job', 'diagnosis'],
    executable: true,
  },
  {
    id: 'export_final_video',
    label: 'Export final video',
    description: 'Queue MP4 export (preview-safe defaults)',
    requiredCapabilities: ['render', 'export'],
    expectedInputs: { projectId: 'string', preset: 'string?' },
    stepTemplates: [{ id: 'export', tool: 'cartoon_export_video', description: 'Queue export' }],
    errorHandling: 'Same as render submit',
    recovery: 'Poll cartoon_get_render_job',
    expectedOutputs: ['renderJobId'],
    executable: true,
  },
];

export function listWorkflowDefinitions(): WorkflowDefinition[] {
  return defs;
}

export function getWorkflowDefinition(id: AgentWorkflowId): WorkflowDefinition {
  const found = defs.find((d) => d.id === id);
  if (!found) throw new Error(`Unknown workflow: ${id}`);
  return found;
}
