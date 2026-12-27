import { z } from 'zod';
import { ColorSchema, Vec3Schema } from './vec.js';

export const LightTypeSchema = z.enum(['ambient', 'directional', 'point', 'spot']);
export type LightType = z.infer<typeof LightTypeSchema>;

export const LightSchema = z.object({
  id: z.string().min(1),
  type: LightTypeSchema,
  color: ColorSchema.default('#ffffff'),
  intensity: z.number().nonnegative().default(1),
  position: Vec3Schema.optional(),
  target: Vec3Schema.optional(),
  castShadow: z.boolean().default(false),
  angle: z.number().optional(),
  penumbra: z.number().optional(),
  distance: z.number().optional(),
});
export type Light = z.infer<typeof LightSchema>;

export const LightingConfigSchema = z.object({
  ambient: z
    .object({
      color: ColorSchema.default('#88aacc'),
      intensity: z.number().nonnegative().default(0.45),
    })
    .default({}),
  lights: z.array(LightSchema).default([]),
  fog: z
    .object({
      enabled: z.boolean().default(false),
      color: ColorSchema.default('#87ceeb'),
      near: z.number().nonnegative().default(20),
      far: z.number().positive().default(80),
    })
    .optional(),
  shadows: z.boolean().default(true),
});
export type LightingConfig = z.infer<typeof LightingConfigSchema>;
