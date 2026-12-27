import { z } from 'zod';
import { ExpressionSchema } from './character.js';
import { EasingSchema } from './vec.js';

export const VisemeIdSchema = z.enum([
  'rest',
  'AI',
  'E',
  'O',
  'U',
  'FV',
  'MBP',
  'L',
  'WQ',
  'CH',
  'TH',
  'DTN',
  'KG',
  'SZ',
]);
export type VisemeId = z.infer<typeof VisemeIdSchema>;

export const VisemeEventSchema = z.object({
  start: z.number().nonnegative(),
  end: z.number().positive(),
  visemeId: VisemeIdSchema,
  intensity: z.number().min(0).max(1).default(1),
  easing: EasingSchema.default('easeInOut'),
});
export type VisemeEvent = z.infer<typeof VisemeEventSchema>;

export const LipSyncDataSchema = z.object({
  method: z.enum(['approximate', 'provider', 'manual']).default('approximate'),
  events: z.array(VisemeEventSchema).default([]),
  notes: z.string().optional(),
});
export type LipSyncData = z.infer<typeof LipSyncDataSchema>;

export const VoiceProviderSchema = z.enum(['espeak', 'browser', 'external', 'recording']);
export type VoiceProvider = z.infer<typeof VoiceProviderSchema>;

export const VoiceProfileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(''),
  characterId: z.string().optional(),
  language: z.string().default('en'),
  provider: VoiceProviderSchema.default('espeak'),
  voiceId: z.string().default('en'),
  pitch: z.number().min(0.5).max(2).default(1),
  speed: z.number().min(0.5).max(2).default(1),
  volume: z.number().min(0).max(1).default(1),
  style: z.string().default('cartoon'),
  emotion: ExpressionSchema.default('neutral'),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});
export type VoiceProfile = z.infer<typeof VoiceProfileSchema>;

export const AudioAssetKindSchema = z.enum([
  'dialogue',
  'music',
  'sfx',
  'ambiance',
  'narration',
  'other',
]);
export type AudioAssetKind = z.infer<typeof AudioAssetKindSchema>;

export const AudioAssetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: AudioAssetKindSchema.default('other'),
  mimeType: z.string().min(1),
  extension: z.string().min(1),
  /** Workspace-relative path under audio/ — never absolute client paths */
  relativePath: z.string().min(1),
  byteSize: z.number().nonnegative(),
  duration: z.number().nonnegative().default(0),
  sampleRate: z.number().positive().optional(),
  channels: z.number().int().positive().optional(),
  source: z.enum(['upload', 'tts', 'procedural', 'import']).default('upload'),
  createdAt: z.string(),
});
export type AudioAsset = z.infer<typeof AudioAssetSchema>;

export const DialogueEmotionSchema = z.enum([
  'happy',
  'sad',
  'angry',
  'surprised',
  'scared',
  'curious',
  'excited',
  'calm',
  'laughing',
  'neutral',
]);
export type DialogueEmotion = z.infer<typeof DialogueEmotionSchema>;

export const DialogueClipSchema = z.object({
  id: z.string().min(1),
  characterId: z.string().min(1),
  text: z.string().min(1),
  voiceProfileId: z.string().optional(),
  audioAssetId: z.string().optional(),
  start: z.number().nonnegative().default(0),
  duration: z.number().positive().default(2),
  playbackRate: z.number().positive().default(1),
  volume: z.number().min(0).max(1).default(1),
  language: z.string().default('en'),
  emotion: DialogueEmotionSchema.default('neutral'),
  subtitleText: z.string().optional(),
  lipSync: LipSyncDataSchema.optional(),
  sceneId: z.string().optional(),
  shotId: z.string().optional(),
  speechSource: z.enum(['tts', 'recording', 'browser-preview', 'placeholder']).default('tts'),
});
export type DialogueClip = z.infer<typeof DialogueClipSchema>;

export const AudioTrackKindSchema = z.enum([
  'dialogue',
  'narration',
  'sfx',
  'music',
  'ambiance',
  'character',
]);
export type AudioTrackKind = z.infer<typeof AudioTrackKindSchema>;

export const AudioTrackSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: AudioTrackKindSchema,
  clipIds: z.array(z.string()).default([]),
  dialogueIds: z.array(z.string()).default([]),
  volume: z.number().min(0).max(1).default(1),
  muted: z.boolean().default(false),
  solo: z.boolean().default(false),
  characterId: z.string().optional(),
  order: z.number().int().nonnegative().default(0),
});
export type AudioTrack = z.infer<typeof AudioTrackSchema>;

export const MixSettingsSchema = z.object({
  masterVolume: z.number().min(0).max(1).default(1),
  dialogueDuckDb: z.number().min(-24).max(0).default(-9),
  duckingEnabled: z.boolean().default(true),
  musicFadeIn: z.number().nonnegative().default(0.5),
  musicFadeOut: z.number().nonnegative().default(0.5),
});
export type MixSettings = z.infer<typeof MixSettingsSchema>;
