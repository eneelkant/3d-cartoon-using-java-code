import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';

export interface OutputMeta {
  sizeBytes: number;
  width?: number;
  height?: number;
  duration?: number;
  fps?: number;
  videoCodec?: string;
  audioCodec?: string;
  formatName?: string;
}

export async function validateRenderOutput(filePath: string): Promise<OutputMeta> {
  const stat = await fs.stat(filePath);
  if (stat.size < 1000) {
    throw new Error(`Output file too small (${stat.size} bytes): ${filePath}`);
  }

  const probe = await ffprobeJson(filePath);
  const video = (probe.streams ?? []).find((s) => s.codec_type === 'video');
  const audio = (probe.streams ?? []).find((s) => s.codec_type === 'audio');
  if (!video) throw new Error('No video stream in output');

  const meta: OutputMeta = {
    sizeBytes: stat.size,
    width: video.width ? Number(video.width) : undefined,
    height: video.height ? Number(video.height) : undefined,
    duration: probe.format?.duration ? Number(probe.format.duration) : undefined,
    fps: parseFps(video.avg_frame_rate ?? video.r_frame_rate),
    videoCodec: video.codec_name,
    audioCodec: audio?.codec_name,
    formatName: probe.format?.format_name,
  };

  if (!meta.width || !meta.height) throw new Error('Unable to determine output dimensions');
  if (meta.duration !== undefined && meta.duration <= 0) {
    throw new Error('Invalid output duration');
  }
  return meta;
}

function parseFps(rate?: string): number | undefined {
  if (!rate || rate === '0/0') return undefined;
  const [a, b] = rate.split('/').map(Number);
  if (!a || !b) return Number(rate) || undefined;
  return a / b;
}

async function ffprobeJson(filePath: string): Promise<{
  streams?: Array<{
    codec_type?: string;
    codec_name?: string;
    width?: number;
    height?: number;
    avg_frame_rate?: string;
    r_frame_rate?: string;
  }>;
  format?: { duration?: string; format_name?: string };
}> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      'ffprobe',
      ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', filePath],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let out = '';
    let err = '';
    child.stdout.on('data', (d) => {
      out += String(d);
    });
    child.stderr.on('data', (d) => {
      err += String(d);
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`ffprobe failed: ${err || code}`));
        return;
      }
      try {
        resolve(JSON.parse(out));
      } catch (error) {
        reject(error);
      }
    });
  });
}

export async function checkSystemHealth(): Promise<{
  ffmpeg: boolean;
  ffprobe: boolean;
  chromeHint: boolean;
}> {
  const has = async (bin: string) =>
    new Promise<boolean>((resolve) => {
      const child = spawn(bin, ['-version'], { stdio: 'ignore' });
      child.on('error', () => resolve(false));
      child.on('close', (code) => resolve(code === 0));
    });
  return {
    ffmpeg: await has('ffmpeg'),
    ffprobe: await has('ffprobe'),
    chromeHint: true,
  };
}
