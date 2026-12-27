import { z } from 'zod';
import { AnimationIntelligenceStateSchema } from './animation-intelligence.js';
import { AudioProjectSchema } from './audio.js';
import { CharacterProfileSchema } from './character.js';
import { FilmSettingsSchema } from './film.js';
import { SceneConfigSchema } from './scene.js';
import { StoryboardDocumentSchema } from './storyboard.js';
import { StylePresetIdSchema } from './style.js';
import { TimelineSchema } from './timeline.js';

export const PROJECT_SCHEMA_VERSION = 1 as const;

export const ProjectMetadataSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(''),
  createdAt: z.string(),
  updatedAt: z.string(),
  schemaVersion: z.literal(1).default(1),
  tags: z.array(z.string()).default([]),
});
export type ProjectMetadata = z.infer<typeof ProjectMetadataSchema>;

export const ProjectDocumentSchema = z.object({
  metadata: ProjectMetadataSchema,
  prompt: z.string().default(''),
  style: StylePresetIdSchema.default('classicCartoon'),
  film: FilmSettingsSchema.optional(),
  storyboard: StoryboardDocumentSchema.optional(),
  scenes: z.array(SceneConfigSchema).default([]),
  characterProfiles: z.array(CharacterProfileSchema).default([]),
  timeline: TimelineSchema.default({}),
  audio: AudioProjectSchema.default({}),
  /** P008 optional animation intelligence layers (backward compatible). */
  animationIntelligence: AnimationIntelligenceStateSchema.default({}),
  selectedSceneId: z.string().optional(),
  selectedShotId: z.string().optional(),
});
export type ProjectDocument = z.infer<typeof ProjectDocumentSchema>;

export const ProjectArchiveSchema = z.object({
  format: z.literal('cartoon-animator-pro'),
  version: z.literal(1),
  project: ProjectDocumentSchema,
});
export type ProjectArchive = z.infer<typeof ProjectArchiveSchema>;
