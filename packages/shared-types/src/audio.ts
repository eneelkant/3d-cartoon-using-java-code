import { z } from 'zod';

export const AudioKindSchema = z.enum(['music', 'sfx', 'voice', 'ambiance']);
export type AudioKind = z.infer<typeof AudioKindSchema>;

export const AudioClipSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  kind: AudioKindSchema,
  src: z.string().optional(),
  procedural: z
    .object({
      type: z.enum(['beep', 'whoosh', 'splash', 'laugh', 'thud', 'birds', 'water']),
      frequency: z.number().positive().optional(),
      duration: z.number().positive().optional(),
    })
    .optional(),
  start: z.number().nonnegative().default(0),
  duration: z.number().positive(),
  volume: z.number().min(0).max(1).default(1),
  fadeIn: z.number().nonnegative().default(0),
  fadeOut: z.number().nonnegative().default(0),
  sceneId: z.string().optional(),
});
export type AudioClip = z.infer<typeof AudioClipSchema>;

export const SubtitleCueSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  start: z.number().nonnegative(),
  end: z.number().positive(),
  sceneId: z.string().optional(),
});
export type SubtitleCue = z.infer<typeof SubtitleCueSchema>;

export const AudioProjectSchema = z.object({
  clips: z.array(AudioClipSchema).default([]),
  subtitles: z.array(SubtitleCueSchema).default([]),
  masterVolume: z.number().min(0).max(1).default(1),
});
export type AudioProject = z.infer<typeof AudioProjectSchema>;
