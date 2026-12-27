import { z } from 'zod';
import {
  AudioAssetSchema,
  AudioTrackSchema,
  DialogueClipSchema,
  MixSettingsSchema,
  VoiceProfileSchema,
} from './dialogue.js';

export const AudioKindSchema = z.enum(['music', 'sfx', 'voice', 'ambiance']);
export type AudioKind = z.infer<typeof AudioKindSchema>;

export const ProceduralSfxTypeSchema = z.enum([
  'beep',
  'whoosh',
  'splash',
  'laugh',
  'thud',
  'birds',
  'water',
  'wind',
  'rain',
  'footsteps',
  'applause',
  'impact',
  'door',
  'bounce',
]);
export type ProceduralSfxType = z.infer<typeof ProceduralSfxTypeSchema>;

export const AudioClipSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: AudioKindSchema,
  src: z.string().optional(),
  assetId: z.string().optional(),
  procedural: z
    .object({
      type: ProceduralSfxTypeSchema,
      frequency: z.number().positive().optional(),
      duration: z.number().positive().optional(),
    })
    .optional(),
  start: z.number().nonnegative().default(0),
  duration: z.number().positive(),
  volume: z.number().min(0).max(1).default(1),
  fadeIn: z.number().nonnegative().default(0),
  fadeOut: z.number().nonnegative().default(0),
  loop: z.boolean().default(false),
  muted: z.boolean().default(false),
  sceneId: z.string().optional(),
  trackId: z.string().optional(),
});
export type AudioClip = z.infer<typeof AudioClipSchema>;

export const SubtitleStyleSchema = z.object({
  fontSize: z.number().positive().default(28),
  position: z.enum(['top', 'center', 'bottom']).default('bottom'),
  align: z.enum(['left', 'center', 'right']).default('center'),
  color: z.string().default('#ffffff'),
  background: z.string().default('#00000099'),
  outline: z.string().default('#000000'),
});
export type SubtitleStyle = z.infer<typeof SubtitleStyleSchema>;

export const SubtitleCueSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  start: z.number().nonnegative(),
  end: z.number().positive(),
  sceneId: z.string().optional(),
  dialogueId: z.string().optional(),
  language: z.string().default('en'),
});
export type SubtitleCue = z.infer<typeof SubtitleCueSchema>;

export const AudioProjectSchema = z.object({
  clips: z.array(AudioClipSchema).default([]),
  subtitles: z.array(SubtitleCueSchema).default([]),
  subtitleStyle: SubtitleStyleSchema.default({}),
  masterVolume: z.number().min(0).max(1).default(1),
  assets: z.array(AudioAssetSchema).default([]),
  voiceProfiles: z.array(VoiceProfileSchema).default([]),
  dialogue: z.array(DialogueClipSchema).default([]),
  tracks: z.array(AudioTrackSchema).default([]),
  mix: MixSettingsSchema.default({}),
});
export type AudioProject = z.infer<typeof AudioProjectSchema>;
