import { z } from 'zod';

export const AgentCapabilityManifestVersion = '1.0.0' as const;

export const AgentClientIdSchema = z.enum(['cursor', 'claude', 'chatgpt', 'gemini']);
export type AgentClientId = z.infer<typeof AgentClientIdSchema>;

export const AgentTransportSchema = z.enum(['stdio', 'streamable-http', 'manual', 'unsupported']);
export type AgentTransport = z.infer<typeof AgentTransportSchema>;

export const AgentWorkflowIdSchema = z.enum([
  'create_film_from_story',
  'create_character_from_description',
  'create_character_animation',
  'generate_storyboard',
  'edit_scene_camera',
  'write_dialogue',
  'assign_voices',
  'generate_lipsync',
  'add_sound_effects',
  'configure_background_music',
  'validate_continuity',
  'submit_render',
  'diagnose_render_failure',
  'export_final_video',
]);
export type AgentWorkflowId = z.infer<typeof AgentWorkflowIdSchema>;

export const AgentWorkflowStatusSchema = z.enum([
  'queued',
  'running',
  'waiting_job',
  'completed',
  'failed',
  'cancelled',
]);
export type AgentWorkflowStatus = z.infer<typeof AgentWorkflowStatusSchema>;

export const AgentWorkflowStepSchema = z.object({
  id: z.string(),
  tool: z.string(),
  description: z.string(),
  status: z.enum(['pending', 'running', 'completed', 'failed', 'skipped']).default('pending'),
  error: z.string().optional(),
  resultSummary: z.record(z.unknown()).optional(),
});
export type AgentWorkflowStep = z.infer<typeof AgentWorkflowStepSchema>;

export const AgentWorkflowRunSchema = z.object({
  id: z.string(),
  workflowId: AgentWorkflowIdSchema,
  projectId: z.string().optional(),
  status: AgentWorkflowStatusSchema,
  inputs: z.record(z.unknown()).default({}),
  steps: z.array(AgentWorkflowStepSchema).default([]),
  renderJobId: z.string().optional(),
  outputs: z.record(z.unknown()).optional(),
  error: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  completedAt: z.string().optional(),
  idempotencyKey: z.string().optional(),
});
export type AgentWorkflowRun = z.infer<typeof AgentWorkflowRunSchema>;

export const AgentClientCompatibilitySchema = z.object({
  clientId: AgentClientIdSchema,
  label: z.string(),
  primaryTransport: AgentTransportSchema,
  alternateTransports: z.array(AgentTransportSchema).default([]),
  mcpSupported: z.boolean(),
  verifiedLive: z.boolean(),
  notes: z.string(),
  configPath: z.string().optional(),
});
export type AgentClientCompatibility = z.infer<typeof AgentClientCompatibilitySchema>;
