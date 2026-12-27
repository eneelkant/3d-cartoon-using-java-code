import { z } from 'zod';
import { ColorSchema, Vec3Schema } from './vec.js';

export const CHARACTER_DEFINITION_VERSION = 1 as const;

export const CharacterKindSchema = z.enum([
  'elephant',
  'monkey',
  'lion',
  'tiger',
  'bear',
  'rabbit',
  'dog',
  'cat',
  'giraffe',
  'gorilla',
  'bird',
  'human',
  'robot',
  'fantasy',
]);
export type CharacterKind = z.infer<typeof CharacterKindSchema>;

export const CharacterCategorySchema = z.enum(['human', 'animal', 'fantasy', 'creature', 'robot']);
export type CharacterCategory = z.infer<typeof CharacterCategorySchema>;

export const HumanPresetSchema = z.enum([
  'cartoonBoy',
  'cartoonGirl',
  'cartoonMan',
  'cartoonWoman',
  'cartoonChild',
]);
export type HumanPreset = z.infer<typeof HumanPresetSchema>;

export const ExpressionSchema = z.enum([
  'neutral',
  'happy',
  'sad',
  'surprised',
  'angry',
  'laughing',
  'scared',
  'curious',
  'crying',
  'sleepy',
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
  'stand',
  'turn',
  'laugh',
  'cry',
  'celebrate',
  'crossBridge',
  'swim',
  'climb',
]);
export type Action = z.infer<typeof ActionSchema>;

export const CharacterProportionsSchema = z.object({
  height: z.number().min(0.4).max(2.5).default(1),
  headSize: z.number().min(0.5).max(2).default(1),
  bodyWidth: z.number().min(0.5).max(2).default(1),
  armLength: z.number().min(0.5).max(2).default(1),
  legLength: z.number().min(0.5).max(2).default(1),
  eyeSize: z.number().min(0.5).max(2).default(1),
  earSize: z.number().min(0.5).max(2.5).default(1),
  tailSize: z.number().min(0).max(2.5).default(1),
});
export type CharacterProportions = z.infer<typeof CharacterProportionsSchema>;

export const CharacterFacialConfigSchema = z.object({
  defaultExpression: ExpressionSchema.default('neutral'),
  blinkEnabled: z.boolean().default(true),
  eyebrowScale: z.number().min(0).max(2).default(1),
  mouthWidth: z.number().min(0.5).max(2).default(1),
});
export type CharacterFacialConfig = z.infer<typeof CharacterFacialConfigSchema>;

export const CharacterAppearanceSchema = z.object({
  primaryColor: ColorSchema.default('#808080'),
  secondaryColor: ColorSchema.default('#ffffff'),
  accentColor: ColorSchema.default('#333333'),
  eyeColor: ColorSchema.default('#222222'),
  hairColor: ColorSchema.optional(),
  materialStyle: z.enum(['toon', 'standard']).default('toon'),
  scale: z.number().positive().default(1),
  proportions: CharacterProportionsSchema.default({}),
  facial: CharacterFacialConfigSchema.default({}),
  humanPreset: HumanPresetSchema.optional(),
});
export type CharacterAppearance = z.infer<typeof CharacterAppearanceSchema>;

export const CharacterInstanceSchema = z.object({
  id: z.string().min(1),
  kind: CharacterKindSchema,
  name: z.string().min(1),
  /** Stable library identity — same character across scenes. */
  libraryCharacterId: z.string().optional(),
  appearance: CharacterAppearanceSchema.default({}),
  /** When set, overrides library appearance for this scene only. */
  appearanceOverride: CharacterAppearanceSchema.partial().optional(),
  position: Vec3Schema.default({ x: 0, y: 0, z: 0 }),
  rotation: Vec3Schema.default({ x: 0, y: 0, z: 0 }),
  expression: ExpressionSchema.default('neutral'),
  action: ActionSchema.default('idle'),
  actionStart: z.number().nonnegative().default(0),
  actionDuration: z.number().positive().default(2),
});
export type CharacterInstance = z.infer<typeof CharacterInstanceSchema>;

/** Library character identity (editable configuration). */
export const CharacterDefinitionSchema = z.object({
  id: z.string().min(1),
  version: z.literal(1).default(1),
  name: z.string().min(1),
  description: z.string().default(''),
  kind: CharacterKindSchema,
  category: CharacterCategorySchema.default('animal'),
  tags: z.array(z.string()).default([]),
  appearance: CharacterAppearanceSchema.default({}),
  defaultAction: ActionSchema.default('idle'),
  defaultExpression: ExpressionSchema.default('neutral'),
  source: z.enum(['procedural', 'imported']).default('procedural'),
  importUri: z.string().optional(),
  createdAt: z.string().default('1970-01-01T00:00:00.000Z'),
  updatedAt: z.string().default('1970-01-01T00:00:00.000Z'),
  notes: z.string().optional(),
});
export type CharacterDefinition = z.infer<typeof CharacterDefinitionSchema>;

/** Backward-compatible profile used on ProjectDocument. */
export const CharacterProfileSchema = CharacterDefinitionSchema;
export type CharacterProfile = CharacterDefinition;

export const AnimationClipIdSchema = z.enum([
  'idle',
  'walk',
  'run',
  'jump',
  'wave',
  'dance',
  'sit',
  'stand',
  'turn',
  'lookAround',
  'laugh',
  'cry',
  'fall',
  'celebrate',
]);
export type AnimationClipId = z.infer<typeof AnimationClipIdSchema>;

export const AnimationClipDefinitionSchema = z.object({
  id: AnimationClipIdSchema,
  name: z.string().min(1),
  description: z.string().default(''),
  duration: z.number().positive(),
  loop: z.boolean().default(true),
  action: ActionSchema,
  supportedKinds: z.array(CharacterKindSchema).default([]),
});
export type AnimationClipDefinition = z.infer<typeof AnimationClipDefinitionSchema>;

export function categoryForKind(kind: CharacterKind): CharacterCategory {
  if (kind === 'human') return 'human';
  if (kind === 'robot') return 'robot';
  if (kind === 'fantasy') return 'fantasy';
  return 'animal';
}

export function resolveInstanceAppearance(
  instance: CharacterInstance,
  library?: CharacterDefinition | null,
): CharacterAppearance {
  const base = library?.appearance ?? {};
  return CharacterAppearanceSchema.parse({
    ...base,
    ...instance.appearance,
    ...instance.appearanceOverride,
  });
}
