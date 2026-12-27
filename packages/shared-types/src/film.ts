import { z } from 'zod';
import { ActionSchema, ExpressionSchema } from './character.js';
import { EasingSchema, Vec3Schema } from './vec.js';

export const FILM_SCHEMA_VERSION = 1 as const;

export const TransitionSchema = z.enum(['cut', 'fade', 'dissolve', 'wipe']);
export type Transition = z.infer<typeof TransitionSchema>;

export const FilmGenreSchema = z.enum([
  'comedy',
  'adventure',
  'educational',
  'animalStory',
  'dialogue',
  'action',
  'shortCartoon',
]);
export type FilmGenre = z.infer<typeof FilmGenreSchema>;

export const CameraShotTypeSchema = z.enum([
  'extremeWide',
  'wide',
  'full',
  'medium',
  'mediumClose',
  'close',
  'extremeClose',
  'overShoulder',
  'twoShot',
  'pov',
  'establishing',
  'highAngle',
  'lowAngle',
  'birdsEye',
]);
export type CameraShotType = z.infer<typeof CameraShotTypeSchema>;

export const CameraMovementSchema = z.enum([
  'static',
  'pan',
  'tilt',
  'dollyIn',
  'dollyOut',
  'zoomIn',
  'zoomOut',
  'tracking',
  'orbit',
  'craneUp',
  'craneDown',
  'follow',
  'focusTransition',
]);
export type CameraMovement = z.infer<typeof CameraMovementSchema>;

export const TransitionEffectSchema = z.object({
  type: TransitionSchema.default('cut'),
  duration: z.number().nonnegative().default(0),
  easing: EasingSchema.default('easeInOut'),
});
export type TransitionEffect = z.infer<typeof TransitionEffectSchema>;

export const FilmShotSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(''),
  shotType: CameraShotTypeSchema.default('medium'),
  movement: CameraMovementSchema.default('static'),
  start: z.number().nonnegative().default(0),
  duration: z.number().positive().default(2),
  characterFocusId: z.string().optional(),
  environmentFocus: z.boolean().default(false),
  lookAt: Vec3Schema.optional(),
  startPosition: Vec3Schema.optional(),
  endPosition: Vec3Schema.optional(),
  fov: z.number().positive().optional(),
  endFov: z.number().positive().optional(),
  easing: EasingSchema.default('easeInOut'),
  transitionOut: TransitionEffectSchema.optional(),
  animationRefs: z
    .array(
      z.object({
        characterId: z.string().min(1),
        action: ActionSchema.optional(),
        expression: ExpressionSchema.optional(),
      }),
    )
    .default([]),
});
export type FilmShot = z.infer<typeof FilmShotSchema>;

export const FilmAspectRatioSchema = z.enum(['16:9', '4:3', '1:1', '9:16']);
export type FilmAspectRatio = z.infer<typeof FilmAspectRatioSchema>;

export const FilmSettingsSchema = z.object({
  schemaVersion: z.literal(1).default(1),
  title: z.string().optional(),
  description: z.string().default(''),
  genre: FilmGenreSchema.default('shortCartoon'),
  targetDuration: z.number().positive().default(60),
  aspectRatio: FilmAspectRatioSchema.default('16:9'),
  fps: z.union([z.literal(24), z.literal(30)]).default(24),
  resolution: z
    .object({
      width: z.number().int().positive().default(1280),
      height: z.number().int().positive().default(720),
    })
    .default({}),
  visualStyle: z.string().default('classicCartoon'),
  templateId: z.string().optional(),
  continuityCheckedAt: z.string().optional(),
});
export type FilmSettings = z.infer<typeof FilmSettingsSchema>;

export const ContinuityIssueSchema = z.object({
  code: z.string().min(1),
  severity: z.enum(['error', 'warning']),
  message: z.string().min(1),
  sceneId: z.string().optional(),
  shotId: z.string().optional(),
  characterId: z.string().optional(),
  fixHint: z.string().optional(),
});
export type ContinuityIssue = z.infer<typeof ContinuityIssueSchema>;

export const ContinuityReportSchema = z.object({
  ok: z.boolean(),
  issues: z.array(ContinuityIssueSchema).default([]),
  checkedAt: z.string(),
});
export type ContinuityReport = z.infer<typeof ContinuityReportSchema>;
