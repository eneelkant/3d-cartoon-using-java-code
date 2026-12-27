import { z } from 'zod';
import { ColorSchema, Vec3Schema } from './vec.js';

export const CharacterKindSchema = z.enum([
  'elephant',
  'monkey',
  'lion',
  'tiger',
  'dog',
  'cat',
  'rabbit',
  'bird',
  'human',
  'robot',
  'fantasy',
]);
export type CharacterKind = z.infer<typeof CharacterKindSchema>;

export const ExpressionSchema = z.enum([
  'neutral',
  'happy',
  'sad',
  'surprised',
  'angry',
  'laughing',
  'scared',
  'curious',
]);
export type Expression = z.infer<typeof ExpressionSchema>;

export const ActionSchema = z.enum([
  'idle',
  'walk',
  'run',
  'jump',
  'fall',
  'dance',
  'wave',
  'lookAround',
  'sit',
  'laugh',
  'crossBridge',
  'swim',
  'climb',
]);
export type Action = z.infer<typeof ActionSchema>;

export const CharacterAppearanceSchema = z.object({
  primaryColor: ColorSchema.default('#808080'),
  secondaryColor: ColorSchema.default('#ffffff'),
  accentColor: ColorSchema.default('#333333'),
  eyeColor: ColorSchema.default('#222222'),
  scale: z.number().positive().default(1),
});
export type CharacterAppearance = z.infer<typeof CharacterAppearanceSchema>;

export const CharacterInstanceSchema = z.object({
  id: z.string().min(1),
  kind: CharacterKindSchema,
  name: z.string().min(1),
  appearance: CharacterAppearanceSchema.default({}),
  position: Vec3Schema.default({ x: 0, y: 0, z: 0 }),
  rotation: Vec3Schema.default({ x: 0, y: 0, z: 0 }),
  expression: ExpressionSchema.default('neutral'),
  action: ActionSchema.default('idle'),
  actionStart: z.number().nonnegative().default(0),
  actionDuration: z.number().positive().default(2),
});
export type CharacterInstance = z.infer<typeof CharacterInstanceSchema>;

export const CharacterProfileSchema = z.object({
  id: z.string().min(1),
  kind: CharacterKindSchema,
  name: z.string().min(1),
  appearance: CharacterAppearanceSchema.default({}),
  notes: z.string().optional(),
});
export type CharacterProfile = z.infer<typeof CharacterProfileSchema>;
