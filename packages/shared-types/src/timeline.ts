import { z } from 'zod';
import { EasingSchema, Vec3Schema } from './vec.js';

export const KeyframePropertySchema = z.enum([
  'position',
  'rotation',
  'scale',
  'opacity',
  'fov',
  'intensity',
  'custom',
]);
export type KeyframeProperty = z.infer<typeof KeyframePropertySchema>;

export const KeyframeSchema = z.object({
  id: z.string().min(1),
  time: z.number().nonnegative(),
  property: KeyframePropertySchema,
  value: z.union([z.number(), Vec3Schema, z.string()]),
  easing: EasingSchema.default('easeInOut'),
});
export type Keyframe = z.infer<typeof KeyframeSchema>;

export const TrackKindSchema = z.enum([
  'character',
  'camera',
  'prop',
  'audio',
  'subtitle',
  'light',
]);
export type TrackKind = z.infer<typeof TrackKindSchema>;

export const AnimationTrackSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: TrackKindSchema,
  targetId: z.string().min(1),
  keyframes: z.array(KeyframeSchema).default([]),
  muted: z.boolean().default(false),
  locked: z.boolean().default(false),
});
export type AnimationTrack = z.infer<typeof AnimationTrackSchema>;

export const TimelineSchema = z.object({
  fps: z.number().int().positive().default(24),
  duration: z.number().nonnegative().default(0),
  tracks: z.array(AnimationTrackSchema).default([]),
});
export type Timeline = z.infer<typeof TimelineSchema>;
