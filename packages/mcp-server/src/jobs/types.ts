import { z } from 'zod';

export const RenderJobStatusSchema = z.enum([
  'queued',
  'validating',
  'preparing',
  'rendering',
  'encoding',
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
  sceneId: z.string().optional(),
  preset: z.enum(['preview', 'standard', 'fullHd', 'ultraHd']).default('preview'),
  format: z.enum(['mp4', 'webm', 'pngSequence']).default('mp4'),
  maxSeconds: z.number().positive().optional(),
  idempotencyKey: z.string().optional(),
  status: RenderJobStatusSchema,
  progress: z.number().min(0).max(1).default(0),
  stage: z.string().default('queued'),
  createdAt: z.string(),
  startedAt: z.string().optional(),
  completedAt: z.string().optional(),
  error: z.string().optional(),
  errorCategory: z.string().optional(),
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
  cancelRequested: z.boolean().default(false),
});
export type RenderJob = z.infer<typeof RenderJobSchema>;
