import { z } from 'zod';
import { ColorSchema } from './vec.js';

export const StylePresetIdSchema = z.enum([
  'classicCartoon',
  'film3d',
  'clay',
  'lowPoly',
  'paperCraft',
  'toon',
  'stylizedCinematic',
  'cuteKids',
  'fantasy',
  'minimalProduct',
]);
export type StylePresetId = z.infer<typeof StylePresetIdSchema>;

export const StyleConfigSchema = z.object({
  id: StylePresetIdSchema,
  label: z.string(),
  palette: z.object({
    primary: ColorSchema,
    secondary: ColorSchema,
    accent: ColorSchema,
    background: ColorSchema,
    fog: ColorSchema.optional(),
  }),
  material: z.enum(['standard', 'toon', 'matte', 'clay', 'paper', 'metal']),
  shadowSoftness: z.number().min(0).max(1).default(0.5),
  cameraFeel: z.enum(['playful', 'cinematic', 'static', 'dynamic']).default('playful'),
  notes: z.string().optional(),
});
export type StyleConfig = z.infer<typeof StyleConfigSchema>;
