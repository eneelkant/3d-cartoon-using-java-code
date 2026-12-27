import { z } from 'zod';

export const RenderJobStatusSchema = z.enum([
  'queued',
  'validating',
  'preparing',
  'rendering',
  'encoding',
  'muxing',
  'verifying',
  'validating_output',
  'completed',
  'failed',
  'cancelling',
  'cancelled',
]);
export type RenderJobStatus = z.infer<typeof RenderJobStatusSchema>;

export const RenderJobSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  filmId: z.string().optional(),
  sceneId: z.string().optional(),
  shotId: z.string().optional(),
  frameStart: z.number().int().nonnegative().optional(),
  frameEnd: z.number().int().nonnegative().optional(),
  preset: z.enum(['preview', 'standard', 'fullHd', 'ultraHd', 'high']).default('preview'),
  profileId: z.enum(['preview', 'standard', 'high', 'ultra']).default('preview'),
  format: z.enum(['mp4', 'webm', 'pngSequence']).default('mp4'),
  includeAudio: z.boolean().default(true),
  burnSubtitles: z.boolean().default(true),
  maxSeconds: z.number().positive().optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
  idempotencyKey: z.string().optional(),
  status: RenderJobStatusSchema,
  progress: z.number().min(0).max(1).default(0),
  stage: z.string().default('queued'),
  currentFrame: z.number().int().nonnegative().default(0),
  totalFrames: z.number().int().nonnegative().default(0),
  estimatedRemainingSec: z.number().nonnegative().optional(),
  workerId: z.string().optional(),
  leaseExpiresAt: z.string().optional(),
  retryCount: z.number().int().nonnegative().default(0),
  maxRetries: z.number().int().nonnegative().default(2),
  createdAt: z.string(),
  startedAt: z.string().optional(),
  completedAt: z.string().optional(),
  error: z.string().optional(),
  errorCategory: z.string().optional(),
  errorClass: z.string().optional(),
  logRelativePath: z.string().optional(),
  outputPath: z.string().optional(),
  outputMeta: z
    .object({
      sizeBytes: z.number().optional(),
      width: z.number().optional(),
      height: z.number().optional(),
      duration: z.number().optional(),
      fps: z.number().optional(),
      videoCodec: z.string().optional(),
      audioCodec: z.string().optional(),
      formatName: z.string().optional(),
    })
    .optional(),
  artifactIds: z.array(z.string()).default([]),
  cancelRequested: z.boolean().default(false),
});
export type RenderJob = z.infer<typeof RenderJobSchema>;

export const TERMINAL_JOB_STATUSES: RenderJobStatus[] = ['completed', 'failed', 'cancelled'];

export const ACTIVE_JOB_STATUSES: RenderJobStatus[] = [
  'queued',
  'validating',
  'preparing',
  'rendering',
  'encoding',
  'muxing',
  'verifying',
  'validating_output',
  'cancelling',
];

export const PRIORITY_WEIGHT: Record<RenderJob['priority'], number> = {
  urgent: 0,
  high: 1,
  normal: 2,
  low: 3,
};
