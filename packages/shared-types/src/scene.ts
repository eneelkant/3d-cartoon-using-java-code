import { z } from 'zod';
import { CameraConfigSchema } from './camera.js';
import { CharacterInstanceSchema } from './character.js';
import { LightingConfigSchema } from './lighting.js';
import { ColorSchema, Vec3Schema } from './vec.js';

export const EnvironmentKindSchema = z.enum([
  'jungle',
  'river',
  'city',
  'ocean',
  'studio',
  'fantasyForest',
  'desert',
  'mountain',
]);
export type EnvironmentKind = z.infer<typeof EnvironmentKindSchema>;

export const TransitionSchema = z.enum(['cut', 'fade', 'dissolve', 'wipe']);
export type Transition = z.infer<typeof TransitionSchema>;

export const PropSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['bridge', 'tree', 'rock', 'house', 'boat', 'cloud', 'custom']),
  position: Vec3Schema.default({ x: 0, y: 0, z: 0 }),
  rotation: Vec3Schema.default({ x: 0, y: 0, z: 0 }),
  scale: Vec3Schema.default({ x: 1, y: 1, z: 1 }),
  color: ColorSchema.optional(),
  breakAt: z.number().nonnegative().optional(),
  metadata: z.record(z.unknown()).optional(),
});
export type Prop = z.infer<typeof PropSchema>;

export const SceneConfigSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().default(''),
  duration: z.number().positive().default(4),
  environment: EnvironmentKindSchema.default('jungle'),
  backgroundColor: ColorSchema.default('#87ceeb'),
  characters: z.array(CharacterInstanceSchema).default([]),
  props: z.array(PropSchema).default([]),
  camera: CameraConfigSchema.default({}),
  lighting: LightingConfigSchema.default({}),
  transitionIn: TransitionSchema.default('cut'),
  transitionOut: TransitionSchema.default('cut'),
  audioTrackIds: z.array(z.string()).default([]),
  subtitleIds: z.array(z.string()).default([]),
});
export type SceneConfig = z.infer<typeof SceneConfigSchema>;
