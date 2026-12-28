#!/usr/bin/env node
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { chromium } from '@playwright/test';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const out = {
  char: path.join(root, 'apps/studio/public/showcase/characters'),
  expr: path.join(root, 'apps/studio/public/showcase/expressions'),
  anim: path.join(root, 'apps/studio/public/showcase/animations'),
  hero: path.join(root, 'apps/studio/public/showcase/hero'),
  og: path.join(root, 'apps/studio/public/showcase/og'),
};
for (const d of Object.values(out)) fs.mkdirSync(d, { recursive: true });

console.log('bundling capture entry…');
const esbuildBin = path.join(
  root,
  'node_modules/.pnpm/esbuild@0.25.12/node_modules/esbuild/bin/esbuild',
);
const threePath = [
  path.join(root, 'apps/studio/node_modules/three'),
  path.join(root, 'node_modules/three'),
].find((p) => fs.existsSync(p));
const bundle = spawnSync(
  esbuildBin,
  [
    path.join(__dirname, 'showcase-capture-entry.ts'),
    '--bundle',
    '--format=esm',
    '--outfile=' + path.join(__dirname, 'showcase-capture-bundle.js'),
    `--alias:three=${threePath}`,
    `--alias:@cartoon/character-engine=${path.join(root, 'packages/character-engine/src/index.ts')}`,
    `--alias:@cartoon/shared-types=${path.join(root, 'packages/shared-types/src/index.ts')}`,
    `--alias:@cartoon/project-core=${path.join(root, 'packages/project-core/src/index.ts')}`,
  ],
  { cwd: root, encoding: 'utf8' },
);
if (bundle.status !== 0) {
  console.error(bundle.stderr || bundle.stdout);
  process.exit(1);
}

const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
};

const server = createServer((req, res) => {
  const url = req.url === '/' ? '/showcase-capture-page.html' : req.url;
  const file = path.join(__dirname, url.replace(/\?.*$/, ''));
  if (!file.startsWith(__dirname) || !fs.existsSync(file)) {
    res.writeHead(404);
    res.end('missing');
    return;
  }
  res.writeHead(200, { 'content-type': mime[path.extname(file)] ?? 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

const PRESETS = [
  ['preset_elephant', 'elephant'],
  ['preset_monkey', 'monkey'],
  ['preset_bear', 'bear'],
  ['preset_giraffe', 'giraffe'],
  ['preset_gorilla', 'gorilla'],
  ['preset_lion', 'lion'],
  ['preset_rabbit', 'rabbit'],
  ['preset_dog', 'dog'],
  ['preset_cat', 'cat'],
  ['preset_fantasy', 'fantasy'],
  ['preset_boy', 'human'],
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 800, height: 800 } });
page.on('pageerror', (e) => console.error('pageerror', e.message));
await page.goto(`${base}/showcase-capture-page.html`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__SHOWCASE__?.ready === true, null, { timeout: 60000 });

async function toWebp(pngPath, webpPath, q = 80) {
  await new Promise((resolve, reject) => {
    const ff = spawn(
      'ffmpeg',
      ['-y', '-i', pngPath, '-quality', String(q), webpPath],
      { stdio: 'ignore' },
    );
    ff.on('exit', (c) => (c === 0 ? resolve() : reject(new Error(`ffmpeg ${pngPath}`))));
  });
  fs.unlinkSync(pngPath);
}

async function shot(destWebp) {
  const png = destWebp.replace(/\.webp$/, '.png');
  await page.locator('canvas').screenshot({ path: png, type: 'png' });
  await toWebp(png, destWebp);
}

async function recordAnim(presetId, action, destMp4, destWebp) {
  await page.evaluate(
    async ({ presetId, action }) => {
      await window.__SHOWCASE__.loadPreset(presetId, 'happy', action);
    },
    { presetId, action },
  );
  const framesDir = path.join(out.anim, '_frames');
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });
  for (let i = 0; i < 24; i += 1) {
    await page.waitForTimeout(50);
    await page.locator('canvas').screenshot({ path: path.join(framesDir, `f${String(i).padStart(3, '0')}.png`) });
  }
  await new Promise((resolve, reject) => {
    const ff = spawn(
      'ffmpeg',
      [
        '-y',
        '-framerate',
        '12',
        '-i',
        path.join(framesDir, 'f%03d.png'),
        '-vf',
        'scale=640:-2',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-an',
        '-movflags',
        '+faststart',
        destMp4,
      ],
      { stdio: 'ignore' },
    );
    ff.on('exit', (c) => (c === 0 ? resolve() : reject(new Error('anim encode'))));
  });
  await toWebp(path.join(framesDir, 'f012.png'), destWebp);
  fs.rmSync(framesDir, { recursive: true, force: true });
}

// Hero duo
await page.evaluate(async () => {
  await window.__SHOWCASE__.loadHeroDuo();
});
await page.waitForTimeout(300);
await shot(path.join(out.hero, 'hero-poster.webp'));
await shot(path.join(out.hero, 'hero-jungle.webp'));
await shot(path.join(out.og, 'og-cover.webp'));
console.log('hero');

// Hero short loop from frames
{
  const framesDir = path.join(out.hero, '_frames');
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });
  for (let i = 0; i < 36; i += 1) {
    await page.waitForTimeout(40);
    await page.locator('canvas').screenshot({ path: path.join(framesDir, `f${String(i).padStart(3, '0')}.png`) });
  }
  await new Promise((resolve, reject) => {
    const ff = spawn(
      'ffmpeg',
      [
        '-y',
        '-framerate',
        '12',
        '-i',
        path.join(framesDir, 'f%03d.png'),
        '-vf',
        'scale=960:-2',
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-an',
        '-movflags',
        '+faststart',
        path.join(out.hero, 'hero-loop.mp4'),
      ],
      { stdio: 'ignore' },
    );
    ff.on('exit', (c) => (c === 0 ? resolve() : reject(new Error('hero loop'))));
  });
  fs.rmSync(framesDir, { recursive: true, force: true });
  console.log('hero-loop');
}

for (const [presetId, slug] of PRESETS) {
  await page.evaluate(
    async ({ presetId }) => {
      await window.__SHOWCASE__.loadPreset(presetId, 'happy', 'idle');
    },
    { presetId },
  );
  await page.waitForTimeout(180);
  await shot(path.join(out.char, `${slug}.webp`));
  console.log('character', slug);
}

for (const expr of ['happy', 'surprised', 'laughing', 'sad', 'angry', 'curious']) {
  await page.evaluate(async ({ expr }) => {
    await window.__SHOWCASE__.loadPreset('preset_elephant', expr, 'idle');
  }, { expr });
  await page.waitForTimeout(120);
  const slug = expr === 'laughing' ? 'laugh' : expr;
  await shot(path.join(out.expr, `elephant-${slug}.webp`));
  console.log('expr elephant', slug);
}

for (const expr of ['laughing', 'sad', 'happy', 'surprised']) {
  await page.evaluate(async ({ expr }) => {
    await window.__SHOWCASE__.loadPreset('preset_monkey', expr, 'idle');
  }, { expr });
  await page.waitForTimeout(120);
  const slug = expr === 'laughing' ? 'laugh' : expr;
  await shot(path.join(out.expr, `monkey-${slug}.webp`));
  console.log('expr monkey', slug);
}

for (const [presetId, slug, action] of [
  ['preset_elephant', 'elephant-wave', 'wave'],
  ['preset_monkey', 'monkey-dance', 'dance'],
  ['preset_bear', 'bear-walk', 'walk'],
  ['preset_giraffe', 'giraffe-idle', 'idle'],
  ['preset_lion', 'lion-roar-idle', 'celebrate'],
  ['preset_rabbit', 'rabbit-jump', 'jump'],
]) {
  await recordAnim(presetId, action, path.join(out.anim, `${slug}.mp4`), path.join(out.anim, `${slug}.webp`));
  console.log('anim', slug);
}

await browser.close();
server.close();
console.log('done');
