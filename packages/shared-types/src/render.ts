import { z } from 'zod';

export const RenderPresetIdSchema = z.enum(['preview', 'standard', 'fullHd', 'ultraHd', 'high']);
export type RenderPresetId = z.infer<typeof RenderPresetIdSchema>;

export const AspectRatioSchema = z.enum(['16:9', '9:16', '1:1', 'custom']);
export type AspectRatio = z.infer<typeof AspectRatioSchema>;

export const ExportFormatSchema = z.enum(['mp4', 'webm', 'pngSequence', 'projectArchive']);
export type ExportFormat = z.infer<typeof ExportFormatSchema>;

export const RenderPresetSchema = z.object({
  id: RenderPresetIdSchema,
  label: z.string(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  fps: z.number().int().positive().default(24),
});
export type RenderPreset = z.infer<typeof RenderPresetSchema>;

export const RENDER_PRESETS: Record<RenderPresetId, RenderPreset> = {
  preview: { id: 'preview', label: 'Preview 480p (fast)', width: 854, height: 480, fps: 24 },
  standard: { id: 'standard', label: 'Standard 720p', width: 1280, height: 720, fps: 24 },
  fullHd: { id: 'fullHd', label: 'Full HD 1080p', width: 1920, height: 1080, fps: 24 },
  high: { id: 'high', label: 'High 1440p', width: 2560, height: 1440, fps: 24 },
  ultraHd: { id: 'ultraHd', label: 'Ultra HD 4K', width: 3840, height: 2160, fps: 24 },
};

export const RenderConfigSchema = z.object({
  preset: RenderPresetIdSchema.default('preview'),
  aspectRatio: AspectRatioSchema.default('16:9'),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  fps: z.number().int().positive().default(24),
  format: ExportFormatSchema.default('mp4'),
  sceneIds: z.array(z.string()).optional(),
  includeAudio: z.boolean().default(true),
  outputDir: z.string().min(1),
  timeoutMs: z.number().int().positive().default(600_000),
});
export type RenderConfig = z.infer<typeof RenderConfigSchema>;

export const RenderProgressSchema = z.object({
  phase: z.enum(['preparing', 'capturing', 'encoding', 'muxing', 'done', 'error', 'cancelled']),
  currentFrame: z.number().int().nonnegative().default(0),
  totalFrames: z.number().int().nonnegative().default(0),
  message: z.string().default(''),
  outputPath: z.string().optional(),
  error: z.string().optional(),
});
export type RenderProgress = z.infer<typeof RenderProgressSchema>;
