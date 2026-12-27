import { z } from 'zod';
import { CharacterKindSchema, ExpressionSchema, ActionSchema } from './character.js';
import { Vec3Schema } from './vec.js';

export const AnimationLayerKindSchema = z.enum([
  'base',
  'facial',
  'ik',
  'retarget',
  'acting',
  'track',
]);
export type AnimationLayerKind = z.infer<typeof AnimationLayerKindSchema>;

export const AnimationLayerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: AnimationLayerKindSchema,
  characterId: z.string().min(1),
  enabled: z.boolean().default(true),
  weight: z.number().min(0).max(1).default(1),
  start: z.number().nonnegative().default(0),
  duration: z.number().positive().optional(),
  /** Optional clip / action this layer modulates */
  clipId: z.string().optional(),
  expression: ExpressionSchema.optional(),
  action: ActionSchema.optional(),
  metadata: z.record(z.unknown()).default({}),
});
export type AnimationLayer = z.infer<typeof AnimationLayerSchema>;

export const IkChainIdSchema = z.enum([
  'leftArm',
  'rightArm',
  'leftLeg',
  'rightLeg',
  'head',
  'tail',
]);
export type IkChainId = z.infer<typeof IkChainIdSchema>;

export const IkTargetSchema = z.object({
  id: z.string().min(1),
  characterId: z.string().min(1),
  chain: IkChainIdSchema,
  target: Vec3Schema,
  enabled: z.boolean().default(true),
  blend: z.number().min(0).max(1).default(1),
  start: z.number().nonnegative().default(0),
  duration: z.number().positive().optional(),
});
export type IkTarget = z.infer<typeof IkTargetSchema>;

export const RetargetMapSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  sourceKind: CharacterKindSchema,
  targetKind: CharacterKindSchema,
  /** Source action/clip id → target action id */
  actionMap: z.record(z.string()).default({}),
  scale: z.number().positive().default(1),
  notes: z.string().default(''),
});
export type RetargetMap = z.infer<typeof RetargetMapSchema>;

export const ActingCueKindSchema = z.enum([
  'emphasis',
  'glance',
  'gesture',
  'reaction',
  'hold',
]);
export type ActingCueKind = z.infer<typeof ActingCueKindSchema>;

export const ActingCueSchema = z.object({
  id: z.string().min(1),
  characterId: z.string().min(1),
  kind: ActingCueKindSchema,
  time: z.number().nonnegative(),
  duration: z.number().positive().default(0.4),
  intensity: z.number().min(0).max(1).default(0.7),
  expression: ExpressionSchema.optional(),
  notes: z.string().default(''),
});
export type ActingCue = z.infer<typeof ActingCueSchema>;

export const AnimationIntelligenceStateSchema = z.object({
  layers: z.array(AnimationLayerSchema).default([]),
  ikTargets: z.array(IkTargetSchema).default([]),
  retargetMaps: z.array(RetargetMapSchema).default([]),
  actingCues: z.array(ActingCueSchema).default([]),
});
export type AnimationIntelligenceState = z.infer<typeof AnimationIntelligenceStateSchema>;

export const EMPTY_ANIMATION_INTELLIGENCE: AnimationIntelligenceState = {
  layers: [],
  ikTargets: [],
  retargetMaps: [],
  actingCues: [],
};
