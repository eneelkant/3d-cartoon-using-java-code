import { z } from 'zod';
import { CameraConfigSchema } from './camera.js';
import { CharacterInstanceSchema } from './character.js';
import {
  FilmShotSchema,
  TransitionEffectSchema,
  TransitionSchema,
  type Transition,
} from './film.js';
import { LightingConfigSchema } from './lighting.js';
import { ColorSchema, Vec3Schema } from './vec.js';

export { TransitionSchema, type Transition };

export const EnvironmentKindSchema = z.enum([
  'jungle',
  'river',
  'city',
  'ocean',
  'studio',
  'fantasyForest',
  'desert',
  'mountain',
  'grassland',
  'beach',
  'village',
  'indoor',
]);
export type EnvironmentKind = z.infer<typeof EnvironmentKindSchema>;

export const TimeOfDaySchema = z.enum(['dawn', 'day', 'dusk', 'night']);
export type TimeOfDay = z.infer<typeof TimeOfDaySchema>;

export const WeatherSchema = z.enum(['clear', 'cloudy', 'rain', 'fog']);
export type Weather = z.infer<typeof WeatherSchema>;

export const PropSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['bridge', 'tree', 'rock', 'house', 'boat', 'cloud', 'custom']),
  position: Vec3Schema.default({ x: 0, y: 0, z: 0 }),
  rotation: Vec3Schema.default({ x: 0, y: 0, z: 0 }),
  scale: Vec3Schema.default({ x: 1, y: 1, z: 1 }),
  color: ColorSchema.optional(),
  breakAt: z.number().nonnegative().optional(),
  /** Stable identity for props reused across scenes */
  libraryPropId: z.string().optional(),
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
  timeOfDay: TimeOfDaySchema.default('day'),
  weather: WeatherSchema.default('clear'),
  characters: z.array(CharacterInstanceSchema).default([]),
  props: z.array(PropSchema).default([]),
  camera: CameraConfigSchema.default({}),
  lighting: LightingConfigSchema.default({}),
  shots: z.array(FilmShotSchema).default([]),
  transitionIn: TransitionSchema.default('cut'),
  transitionOut: TransitionSchema.default('cut'),
  transitionInEffect: TransitionEffectSchema.optional(),
  transitionOutEffect: TransitionEffectSchema.optional(),
  audioTrackIds: z.array(z.string()).default([]),
  subtitleIds: z.array(z.string()).default([]),
});
export type SceneConfig = z.infer<typeof SceneConfigSchema>;
