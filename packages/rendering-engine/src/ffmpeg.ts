import type { ExportFormat } from '@cartoon/shared-types';
import { frameFileName } from './paths.js';

export interface FfmpegEncodeOptions {
  framesDir: string;
  outputPath: string;
  fps: number;
  format: ExportFormat;
  audioPath?: string;
  width: number;
  height: number;
}

export function buildFfmpegArgs(options: FfmpegEncodeOptions): string[] {
  if (options.format === 'pngSequence' || options.format === 'projectArchive') {
    throw new Error(`FFmpeg encode not used for format: ${options.format}`);
  }

  const args = [
    '-y',
    '-framerate',
    String(options.fps),
    '-i',
    `${options.framesDir}/${frameFileName(0).replace('000000', '%06d')}`,
  ];

  if (options.audioPath) {
    args.push('-i', options.audioPath);
  }

  if (options.format === 'webm') {
    args.push('-c:v', 'libvpx-vp9', '-b:v', '2M', '-pix_fmt', 'yuv420p');
    if (options.audioPath) args.push('-c:a', 'libopus');
  } else {
    args.push(
      '-c:v',
      'libx264',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      '-crf',
      '18',
    );
    if (options.audioPath) args.push('-c:a', 'aac', '-b:a', '192k');
  }

  args.push('-s', `${options.width}x${options.height}`);
  if (options.audioPath) args.push('-shortest');
  args.push(options.outputPath);
  return args;
}

export function parseFfmpegProgress(line: string, fps: number, totalFrames: number): number | null {
  const match = /frame=\s*(\d+)/.exec(line);
  if (!match?.[1]) return null;
  const frame = Number(match[1]);
  if (!Number.isFinite(frame) || totalFrames <= 0 || fps <= 0) return null;
  return Math.min(1, frame / totalFrames);
}
