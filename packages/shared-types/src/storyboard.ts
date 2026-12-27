import { z } from 'zod';
import { ActionSchema, CharacterKindSchema, ExpressionSchema } from './character.js';
import { CameraShotTypeSchema, CameraMovementSchema, TransitionSchema } from './film.js';
import { EnvironmentKindSchema } from './scene.js';
import { StylePresetIdSchema } from './style.js';
import { Vec3Schema } from './vec.js';

export const StoryboardCharacterSchema = z.object({
  id: z.string().min(1),
  kind: CharacterKindSchema,
  name: z.string().min(1),
  role: z.string().optional(),
});
export type StoryboardCharacter = z.infer<typeof StoryboardCharacterSchema>;

export const StoryboardActionSchema = z.object({
  characterId: z.string().min(1),
  action: ActionSchema,
  expression: ExpressionSchema.default('neutral'),
  start: z.number().nonnegative(),
  duration: z.number().positive(),
  position: Vec3Schema.optional(),
  notes: z.string().optional(),
});
export type StoryboardAction = z.infer<typeof StoryboardActionSchema>;

export const StoryboardCameraInstructionSchema = z.object({
  shot: z.enum(['wide', 'medium', 'close', 'tracking', 'orbit', 'dolly', 'pov']),
  shotType: CameraShotTypeSchema.optional(),
  movement: CameraMovementSchema.optional(),
  description: z.string(),
  start: z.number().nonnegative(),
  duration: z.number().positive(),
  characterFocusId: z.string().optional(),
});
export type StoryboardCameraInstruction = z.infer<typeof StoryboardCameraInstructionSchema>;

export const StoryboardSceneSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  duration: z.number().positive(),
  environment: EnvironmentKindSchema,
  characters: z.array(z.string()).default([]),
  characterPositions: z.record(Vec3Schema).default({}),
  actions: z.array(StoryboardActionSchema).default([]),
  camera: z.array(StoryboardCameraInstructionSchema).default([]),
  lightingNotes: z.string().optional(),
  transitionIn: TransitionSchema.default('cut'),
  transitionOut: TransitionSchema.default('cut'),
  audioNotes: z.string().optional(),
  timelineNotes: z.string().optional(),
});
export type StoryboardScene = z.infer<typeof StoryboardSceneSchema>;

export const StoryboardDocumentSchema = z.object({
  version: z.literal(1),
  title: z.string().min(1),
  prompt: z.string().min(1),
  style: StylePresetIdSchema.default('classicCartoon'),
  summary: z.string().default(''),
  characters: z.array(StoryboardCharacterSchema).default([]),
  scenes: z.array(StoryboardSceneSchema).min(1),
  totalDuration: z.number().positive(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type StoryboardDocument = z.infer<typeof StoryboardDocumentSchema>;
