import { z } from 'zod';
import { ExportFormatSchema, RenderPresetIdSchema } from './render.js';

/** Production-facing profile ids (maps onto renderer presets + high). */
export const ProductionProfileIdSchema = z.enum(['preview', 'standard', 'high', 'ultra']);
export type ProductionProfileId = z.infer<typeof ProductionProfileIdSchema>;

export const RenderJobPrioritySchema = z.enum(['low', 'normal', 'high', 'urgent']);
export type RenderJobPriority = z.infer<typeof RenderJobPrioritySchema>;

export const ErrorClassSchema = z.enum([
  'validation',
  'transient',
  'resource',
  'ffmpeg',
  'browser',
  'asset',
  'timeout',
  'cancelled',
  'unknown',
]);
export type ErrorClass = z.infer<typeof ErrorClassSchema>;

export const ProductionRenderProfileSchema = z.object({
  id: ProductionProfileIdSchema,
  label: z.string(),
  description: z.string().default(''),
  /** Maps to renderer CLI --preset (ultra→ultraHd, high→custom dims). */
  rendererPreset: RenderPresetIdSchema,
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  fps: z.number().int().positive().default(24),
  videoCodec: z.enum(['libx264', 'libvpx-vp9']).default('libx264'),
  audioCodec: z.enum(['aac', 'libopus', 'none']).default('aac'),
  videoCrf: z.number().int().min(0).max(51).default(18),
  audioBitrate: z.string().default('192k'),
  container: ExportFormatSchema.default('mp4'),
  quality: z.enum(['draft', 'balanced', 'high', 'ultra']).default('balanced'),
  hardwareDependent: z.boolean().default(false),
  maxRecommendedSeconds: z.number().positive().optional(),
});
export type ProductionRenderProfile = z.infer<typeof ProductionRenderProfileSchema>;

export const PRODUCTION_RENDER_PROFILES: Record<ProductionProfileId, ProductionRenderProfile> = {
  preview: {
    id: 'preview',
    label: 'Preview',
    description: 'Fast local preview (854×480). Use for iteration and CI smoke.',
    rendererPreset: 'preview',
    width: 854,
    height: 480,
    fps: 24,
    videoCodec: 'libx264',
    audioCodec: 'aac',
    videoCrf: 23,
    audioBitrate: '128k',
    container: 'mp4',
    quality: 'draft',
    hardwareDependent: false,
    maxRecommendedSeconds: 30,
  },
  standard: {
    id: 'standard',
    label: 'Standard 1080p',
    description: 'Balanced 1920×1080 @ 24fps for production drafts.',
    rendererPreset: 'fullHd',
    width: 1920,
    height: 1080,
    fps: 24,
    videoCodec: 'libx264',
    audioCodec: 'aac',
    videoCrf: 18,
    audioBitrate: '192k',
    container: 'mp4',
    quality: 'balanced',
    hardwareDependent: false,
    maxRecommendedSeconds: 120,
  },
  high: {
    id: 'high',
    label: 'High 1440p',
    description: '2560×1440 @ 24fps — higher GPU/CPU cost.',
    rendererPreset: 'fullHd',
    width: 2560,
    height: 1440,
    fps: 24,
    videoCodec: 'libx264',
    audioCodec: 'aac',
    videoCrf: 17,
    audioBitrate: '192k',
    container: 'mp4',
    quality: 'high',
    hardwareDependent: false,
    maxRecommendedSeconds: 90,
  },
  ultra: {
    id: 'ultra',
    label: 'Ultra 4K',
    description: '3840×2160 — hardware-dependent; may be refused on small hosts.',
    rendererPreset: 'ultraHd',
    width: 3840,
    height: 2160,
    fps: 24,
    videoCodec: 'libx264',
    audioCodec: 'aac',
    videoCrf: 16,
    audioBitrate: '256k',
    container: 'mp4',
    quality: 'ultra',
    hardwareDependent: true,
    maxRecommendedSeconds: 60,
  },
};

export const RenderArtifactKindSchema = z.enum([
  'video',
  'audioMix',
  'frameSequence',
  'preview',
  'log',
  'report',
  'subtitle',
]);
export type RenderArtifactKind = z.infer<typeof RenderArtifactKindSchema>;

export const RenderArtifactSchema = z.object({
  id: z.string().min(1),
  jobId: z.string().min(1),
  projectId: z.string().min(1),
  kind: RenderArtifactKindSchema,
  name: z.string().min(1),
  relativePath: z.string().min(1),
  mimeType: z.string().min(1),
  byteSize: z.number().nonnegative().default(0),
  createdAt: z.string(),
  expiresAt: z.string().optional(),
  meta: z.record(z.unknown()).optional(),
});
export type RenderArtifact = z.infer<typeof RenderArtifactSchema>;

export const WorkerCapabilitySchema = z.object({
  maxWidth: z.number().int().positive(),
  maxHeight: z.number().int().positive(),
  formats: z.array(ExportFormatSchema).default(['mp4', 'webm', 'pngSequence']),
  includeAudio: z.boolean().default(true),
  profiles: z.array(ProductionProfileIdSchema).default(['preview', 'standard', 'high', 'ultra']),
});
export type WorkerCapability = z.infer<typeof WorkerCapabilitySchema>;

export const RenderWorkerSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['local', 'remote']).default('local'),
  status: z.enum(['idle', 'busy', 'offline', 'draining']).default('idle'),
  hostname: z.string().default('localhost'),
  capabilities: WorkerCapabilitySchema,
  currentJobId: z.string().optional(),
  lastHeartbeatAt: z.string(),
  registeredAt: z.string(),
});
export type RenderWorker = z.infer<typeof RenderWorkerSchema>;
