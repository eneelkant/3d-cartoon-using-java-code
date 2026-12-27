#!/usr/bin/env node
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import {
  DEFAULT_VOICE_PROFILES,
  EspeakTtsProvider,
  generateApproximateLipSync,
  mixProjectAudioToWav,
} from '@cartoon/audio-engine/node';
import {
  assertSafePath,
  buildFfmpegArgs,
  CancelToken,
  frameFileName,
  resolveDimensions,
} from '@cartoon/rendering-engine';
import { RenderConfigSchema, type ProjectDocument } from '@cartoon/shared-types';
import { DeterministicMockDirector, storyboardToProject } from '@cartoon/storyboard-engine';
import { totalFrames } from '@cartoon/timeline-engine';

function arg(name: string, fallback?: string): string | undefined {
  const idx = process.argv.indexOf(name);
  if (idx >= 0) return process.argv[idx + 1];
  return fallback;
}

function hasFlag(name: string): boolean {
  return process.argv.includes(name);
}

async function loadProject(): Promise<ProjectDocument> {
  const example = arg('--example');
  const projectPath = arg('--project');
  if (example === 'elephant-monkey' || (!example && !projectPath)) {
    const director = new DeterministicMockDirector();
    const storyboard = await director.generate({
      prompt:
        'Create a funny 3D cartoon animation of an elephant and a monkey in a jungle. The elephant crosses a wooden bridge, the bridge breaks, the elephant falls into the river and the monkey laughs.',
      title: 'Elephant and Monkey Jungle Adventure',
      style: 'classicCartoon',
    });
    return storyboardToProject(storyboard);
  }
  if (!projectPath) throw new Error('Provide --example elephant-monkey or --project <file.json>');
  const raw = await fs.readFile(path.resolve(projectPath), 'utf8');
  return JSON.parse(raw) as ProjectDocument;
}

function startStaticServer(root: string): Promise<{ port: number; close: () => Promise<void> }> {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const urlPath = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/');
        const safe = assertSafePath(root, '.' + (urlPath === '/' ? '/index.html' : urlPath));
        const data = await fs.readFile(safe);
        const ext = path.extname(safe);
        const type =
          ext === '.html'
            ? 'text/html'
            : ext === '.js'
              ? 'text/javascript'
              : ext === '.css'
                ? 'text/css'
                : 'application/octet-stream';
        res.writeHead(200, { 'Content-Type': type });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('not found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') {
        reject(new Error('Failed to bind render server'));
        return;
      }
      resolve({
        port: address.port,
        close: () => new Promise((res, rej) => server.close((err) => (err ? rej(err) : res()))),
      });
    });
  });
}

async function main(): Promise<void> {
  const workspace = path.resolve(arg('--workspace', process.cwd())!);
  const outRel = arg('--out', 'render-output/elephant-monkey')!;
  const outDir = assertSafePath(workspace, outRel);
  const preset = (arg('--preset', 'preview') ?? 'preview') as
    'preview' | 'standard' | 'fullHd' | 'ultraHd' | 'high';
  const format = (arg('--format', 'mp4') ?? 'mp4') as 'mp4' | 'webm' | 'pngSequence';
  const cancel = new CancelToken();
  process.on('SIGINT', () => cancel.cancel());

  const project = await loadProject();
  const maxSeconds = Number(arg('--max-seconds') ?? project.timeline.duration ?? 1);
  const renderDuration = Math.min(project.timeline.duration || 1, Math.max(0.5, maxSeconds));
  const widthOverride = arg('--width');
  const heightOverride = arg('--height');
  const config = RenderConfigSchema.parse({
    preset: preset === 'high' ? 'high' : preset,
    format,
    fps: project.timeline.fps || 24,
    outputDir: outDir,
    includeAudio: !hasFlag('--no-audio'),
    width: widthOverride ? Number(widthOverride) : undefined,
    height: heightOverride ? Number(heightOverride) : undefined,
    aspectRatio: widthOverride || heightOverride ? 'custom' : '16:9',
  });
  const dims = resolveDimensions(config);
  const frames = totalFrames(renderDuration, dims.fps);
  const framesDir = path.join(outDir, 'frames');
  await fs.mkdir(framesDir, { recursive: true });

  console.log(
    `Rendering ${project.metadata.name}: ${frames} frames @ ${dims.width}x${dims.height} ${dims.fps}fps`,
  );

  const here = path.dirname(fileURLToPath(import.meta.url));
  const pageDir = path.join(here, 'render-page');
  const serveDir = path.join(outDir, 'page');
  await fs.cp(pageDir, serveDir, { recursive: true });
  const html = await fs.readFile(path.join(serveDir, 'index.html'), 'utf8');
  await fs.writeFile(
    path.join(serveDir, 'index.html'),
    html.replace(
      '/*__BOOT__*/',
      `window.__CARTOON_PROJECT__ = ${JSON.stringify(project)};\nwindow.__CARTOON_SIZE__ = ${JSON.stringify(dims)};`,
    ),
    'utf8',
  );

  const server = await startStaticServer(serveDir);
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: dims.width, height: dims.height },
      deviceScaleFactor: 1,
    });
    page.on('pageerror', (err) => console.error('pageerror', err));
    await page.goto(`http://127.0.0.1:${server.port}/index.html`, {
      waitUntil: 'networkidle',
      timeout: 120_000,
    });
    await page.waitForFunction(() => window.__CARTOON_READY__ === true, null, { timeout: 120_000 });

    for (let i = 0; i < frames; i += 1) {
      cancel.throwIfCancelled();
      const time = i / dims.fps;
      await page.evaluate((t) => window.__CARTOON_SET_TIME__?.(t), time);
      await page.screenshot({ path: path.join(framesDir, frameFileName(i)), type: 'png' });
      if (i % Math.max(1, Math.floor(frames / 10)) === 0) {
        console.log(`Captured frame ${i + 1}/${frames}`);
      }
    }

    if (format === 'pngSequence') {
      console.log(`PNG sequence written to ${framesDir}`);
      return;
    }

    let audioPath: string | undefined;
    if (config.includeAudio) {
      audioPath = path.join(outDir, 'audio.wav');
      const dialogueWavPaths: Record<string, string> = {};
      const audioRoot = path.join(outDir, 'dialogue-wav');
      await fs.mkdir(audioRoot, { recursive: true });
      const tts = new EspeakTtsProvider();
      const profiles = [...(project.audio?.voiceProfiles ?? []), ...DEFAULT_VOICE_PROFILES];

      for (const clip of project.audio?.dialogue ?? []) {
        if (!clip.lipSync?.events?.length) {
          clip.lipSync = generateApproximateLipSync(clip.text, clip.duration);
        }
        const profile =
          profiles.find((p) => p.id === clip.voiceProfileId) ??
          profiles.find((p) => p.characterId === clip.characterId) ??
          profiles[0]!;
        const wavOut = path.join(audioRoot, `${clip.id}.wav`);
        try {
          await tts.synthesize(clip.text, profile, wavOut);
          dialogueWavPaths[clip.id] = wavOut;
          if (clip.audioAssetId) dialogueWavPaths[clip.audioAssetId] = wavOut;
        } catch (err) {
          console.warn(`TTS failed for ${clip.id}, using silence:`, err);
        }
      }

      const clips = [...(project.audio?.clips ?? [])];
      if (clips.length === 0 && (project.audio?.dialogue?.length ?? 0) === 0) {
        clips.push({
          id: 'ambience_default',
          name: 'Jungle birds',
          kind: 'ambiance',
          procedural: { type: 'birds', duration: Math.max(1, renderDuration) },
          start: 0,
          duration: Math.max(1, renderDuration),
          volume: 0.35,
          fadeIn: 0.5,
          fadeOut: 0.5,
          loop: false,
          muted: false,
        });
      }

      // Resolve asset-relative WAV paths under workspace when present
      for (const clip of clips) {
        if (clip.src && !path.isAbsolute(clip.src)) {
          clip.src = path.join(workspace, clip.src);
        }
      }

      const wavBuf = await mixProjectAudioToWav({
        clips,
        dialogue: project.audio?.dialogue ?? [],
        dialogueWavPaths,
        duration: renderDuration,
        mix: project.audio?.mix,
      });
      await fs.writeFile(audioPath, Buffer.from(wavBuf));

      // Also write audio-only mix for inspection
      await fs.writeFile(path.join(outDir, 'mix-only.wav'), Buffer.from(wavBuf));
    }

    const outputPath = path.join(outDir, `film.${format === 'webm' ? 'webm' : 'mp4'}`);
    const ffmpegArgs = buildFfmpegArgs({
      framesDir,
      outputPath,
      fps: dims.fps,
      format,
      audioPath,
      width: dims.width,
      height: dims.height,
    });
    console.log('Encoding with ffmpeg…');
    await runFfmpeg(ffmpegArgs);
    console.log(`Wrote ${outputPath}`);
    await validateOutput(outputPath, renderDuration);
  } finally {
    await browser.close();
    await server.close();
  }
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}`));
    });
  });
}

async function validateOutput(file: string, expectedDuration: number): Promise<void> {
  const stat = await fs.stat(file);
  if (stat.size < 1000) throw new Error(`Output file too small: ${file}`);
  await new Promise<void>((resolve) => {
    const probe = spawn(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let out = '';
    probe.stdout.on('data', (d) => {
      out += String(d);
    });
    probe.on('close', (code) => {
      if (code === 0) {
        console.log(
          `Validated duration≈${Number(out.trim()).toFixed(2)}s (expected ~${expectedDuration.toFixed(2)}s), size=${stat.size} bytes`,
        );
      } else {
        console.log(`Output exists (${stat.size} bytes)`);
      }
      resolve();
    });
    probe.on('error', () => resolve());
  });
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
