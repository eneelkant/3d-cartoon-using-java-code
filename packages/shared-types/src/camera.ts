import { z } from 'zod';
import { Vec3Schema } from './vec.js';

export const CameraTypeSchema = z.enum(['perspective', 'orthographic']);
export type CameraType = z.infer<typeof CameraTypeSchema>;

export const CameraKeyframeSchema = z.object({
  time: z.number().nonnegative(),
  position: Vec3Schema,
  lookAt: Vec3Schema,
  fov: z.number().positive().optional(),
  zoom: z.number().positive().optional(),
});
export type CameraKeyframe = z.infer<typeof CameraKeyframeSchema>;

export const CameraConfigSchema = z.object({
  type: CameraTypeSchema.default('perspective'),
  position: Vec3Schema.default({ x: 8, y: 6, z: 12 }),
  lookAt: Vec3Schema.default({ x: 0, y: 1, z: 0 }),
  fov: z.number().positive().default(45),
  near: z.number().positive().default(0.1),
  far: z.number().positive().default(500),
  keyframes: z.array(CameraKeyframeSchema).default([]),
});
export type CameraConfig = z.infer<typeof CameraConfigSchema>;
