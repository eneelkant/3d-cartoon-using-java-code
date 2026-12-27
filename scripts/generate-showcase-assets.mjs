#!/usr/bin/env node
/**
 * Generate original showcase visual assets from the procedural character engine.
 * Output: apps/studio/public/showcase/{hero,characters,animations,expressions,films,workflow,og}
 */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const scriptsDir = __dirname;
const showcaseRoot = path.join(root, 'apps/studio/public/showcase');
const dirs = ['hero', 'characters', 'animations', 'expressions', 'films', 'workflow', 'og'];
for (const d of dirs) {
  fs.mkdirSync(path.join(showcaseRoot, d), { recursive: true });
}

const CHARACTER_PRESETS = [
  ['preset_elephant', 'elephant'],
  ['preset_monkey', 'monkey'],
  ['preset_bear', 'bear'],
  ['preset_giraffe', 'giraffe'],
  ['preset_gorilla', 'gorilla'],
  ['preset_lion', 'lion'],
  ['preset_rabbit', 'rabbit'],
  ['preset_fantasy', 'fantasy'],
];

const EXPRESSIONS = [
  ['happy', 'happy'],
  ['surprised', 'surprised'],
  ['laughing', 'laugh'],
  ['sad', 'sad'],
  ['angry', 'angry'],
  ['curious', 'curious'],
];

const ANIMATION_STILLS = [
  ['walk', 'walk'],
  ['run', 'run'],
  ['wave', 'wave'],
  ['dance', 'dance'],
  ['jump', 'jump'],
  ['idle', 'idle'],
];

function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: opts.inherit ? 'inherit' : 'pipe', ...opts });
    let out = '';
    if (!opts.inherit && child.stdout) child.stdout.on('data', (d) => (out += d));
    child.on('error', reject);
    child.on('exit', (code) => (code === 0 ? resolve(out) : reject(new Error(`${cmd} exit ${code}`))));
  });
}

async function bundleCapture() {
  const out = path.join(scriptsDir, 'showcase-capture-bundle.js');
  const entry = path.join(scriptsDir, 'showcase-capture-entry.ts');
  const esbuild = path.join(
    root,
    'node_modules/.pnpm/esbuild@0.25.12/node_modules/esbuild/bin/esbuild',
  );
  const threeRoot = path.join(root, 'apps/studio/node_modules/three');
  await run(
    esbuild,
    [
      entry,
      '--bundle',
      '--format=esm',
      `--outfile=${out}`,
      '--platform=browser',
      `--alias:three=${threeRoot}`,
    ],
    { cwd: root, inherit: true },
  );
  return out;
}

function startStaticServer(port, extraRoutes = {}) {
  const mime = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.mjs': 'text/javascript',
  };
  return new Promise((resolve) => {
    const server = createServer((req, res) => {
      let rel = decodeURIComponent((req.url ?? '/').split('?')[0]);
      if (extraRoutes[rel]) {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(extraRoutes[rel]);
        return;
      }
      if (rel === '/') rel = '/showcase-capture-page.html';
      const file = path.join(scriptsDir, rel.replace(/^\//, ''));
      if (!file.startsWith(scriptsDir) || !fs.existsSync(file)) {
        res.writeHead(404);
        res.end();
        return;
      }
      const ext = path.extname(file);
      res.writeHead(200, { 'Content-Type': mime[ext] ?? 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

async function pngToWebp(png, webp, extraArgs = []) {
  await run('ffmpeg', ['-y', '-i', png, ...extraArgs, webp], { stdio: 'ignore' });
  fs.unlinkSync(png);
}

async function waitForServer(url, ms = 90000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Server timeout: ${url}`);
}

async function captureFromEngine() {
  await bundleCapture();
  const staticPort = 5198;
  const pageHtml = path.join(scriptsDir, 'showcase-capture-page.html');
  let html = fs.readFileSync(pageHtml, 'utf8');
  html = html.replace('./showcase-capture-bundle.js', '/showcase-capture-bundle.js');
  const staticSrv = await startStaticServer(staticPort, { '/capture.html': html });

  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 800 } });

  try {
    await page.goto(`http://127.0.0.1:${staticPort}/capture.html`, {
      waitUntil: 'load',
      timeout: 120_000,
    });
    await page.waitForFunction(() => window.__SHOWCASE__?.ready, { timeout: 60_000 });
    const canvas = page.locator('#c');

    for (const [presetId, slug] of CHARACTER_PRESETS) {
      await page.evaluate(
        async ({ presetId }) => {
          await window.__SHOWCASE__.loadPreset(presetId, 'neutral', 'idle');
        },
        { presetId },
      );
      await page.waitForTimeout(400);
      const png = path.join(showcaseRoot, 'characters', `${slug}.png`);
      const webp = path.join(showcaseRoot, 'characters', `${slug}.webp`);
      await canvas.screenshot({ path: png });
      await pngToWebp(png, webp, ['-quality', '88']);
      console.log('character', webp);
    }

    for (const [expr, fileSuffix] of EXPRESSIONS) {
      await page.evaluate(
        async ({ expr }) => {
          await window.__SHOWCASE__.loadPreset('preset_elephant', expr, 'idle');
        },
        { expr },
      );
      await page.waitForTimeout(350);
      const png = path.join(showcaseRoot, 'expressions', `elephant-${fileSuffix}.png`);
      const webp = path.join(showcaseRoot, 'expressions', `elephant-${fileSuffix}.webp`);
      await canvas.screenshot({ path: png });
      await pngToWebp(png, webp, ['-quality', '88']);
      console.log('expression', webp);
    }

    for (const [action, fileSuffix] of ANIMATION_STILLS) {
      await page.evaluate(
        async ({ action }) => {
          await window.__SHOWCASE__.loadPreset('preset_monkey', 'happy', action);
        },
        { action },
      );
      await page.waitForTimeout(900);
      const png = path.join(showcaseRoot, 'animations', `monkey-${fileSuffix}.png`);
      const webp = path.join(showcaseRoot, 'animations', `monkey-${fileSuffix}.webp`);
      await canvas.screenshot({ path: png });
      await pngToWebp(png, webp, ['-quality', '88']);
      console.log('animation', webp);
    }

    // OG image: elephant hero frame resized to 1200x630
    await page.evaluate(async () => {
      await window.__SHOWCASE__.loadPreset('preset_gorilla', 'happy', 'wave');
    });
    await page.waitForTimeout(500);
    const ogPng = path.join(showcaseRoot, 'og', 'og-source.png');
    await canvas.screenshot({ path: ogPng });
    const ogWebp = path.join(showcaseRoot, 'og', 'og-image.webp');
    await run(
      'ffmpeg',
      [
        '-y',
        '-i',
        ogPng,
        '-vf',
        'scale=1200:630:force_original_aspect_ratio=increase,crop=1200:630',
        ogWebp,
      ],
      { stdio: 'ignore' },
    );
    fs.unlinkSync(ogPng);
    console.log('og', ogWebp);

    // Hero poster from engine (high-res elephant)
    await page.evaluate(async () => {
      await window.__SHOWCASE__.loadPreset('preset_elephant', 'curious', 'idle');
    });
    await page.waitForTimeout(400);
    const heroPng = path.join(showcaseRoot, 'hero', 'hero-poster.png');
    await canvas.screenshot({ path: heroPng });
    await pngToWebp(heroPng, path.join(showcaseRoot, 'hero', 'hero-poster.webp'), [
      '-quality',
      '90',
    ]);
  } finally {
    await browser.close();
    staticSrv.close();
  }
}

async function captureStudioHero() {
  const vite = spawn(
    'pnpm',
    ['--filter', '@cartoon/studio', 'exec', 'vite', '--host', '127.0.0.1', '--port', '5173'],
    { cwd: root, stdio: 'pipe' },
  );
  try {
    await waitForServer('http://127.0.0.1:5173/');
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Open Elephant & Monkey demo/i }).click();
    await expectStudio(page);
    await page.waitForTimeout(2500);
    const canvas = page.locator('canvas').first();
    await canvas.waitFor({ state: 'visible', timeout: 30_000 });
    const png = path.join(showcaseRoot, 'hero', 'hero-jungle.png');
    await canvas.screenshot({ path: png });
    await pngToWebp(png, path.join(showcaseRoot, 'hero', 'hero-jungle.webp'), ['-quality', '88']);
    console.log('hero-jungle captured');

    await page.getByRole('button', { name: 'Pause' }).click().catch(() => undefined);
    const wfPng = path.join(showcaseRoot, 'workflow', 'studio-capture.png');
    await page.screenshot({ path: wfPng, fullPage: false });
    await pngToWebp(
      wfPng,
      path.join(showcaseRoot, 'workflow', 'studio-viewport.webp'),
      ['-quality', '85'],
    );
    await browser.close();
  } finally {
    vite.kill('SIGTERM');
  }
}

async function expectStudio(page) {
  await page.getByText(/Elephant and Monkey Jungle Adventure/i).first().waitFor({
    timeout: 45_000,
  });
}

async function processVideos() {
  const srcFilm = path.join(root, 'render-output/elephant-monkey/film.mp4');
  const dstFilm = path.join(showcaseRoot, 'films', 'jungle-adventure-preview.mp4');
  if (fs.existsSync(srcFilm)) {
    await run(
      'ffmpeg',
      [
        '-y',
        '-i',
        srcFilm,
        '-vf',
        'scale=-2:720',
        '-c:v',
        'libx264',
        '-crf',
        '28',
        '-preset',
        'fast',
        '-an',
        '-movflags',
        '+faststart',
        dstFilm,
      ],
      { stdio: 'ignore' },
    );
    const posterPng = path.join(showcaseRoot, 'films', '_poster.png');
    await run(
      'ffmpeg',
      ['-y', '-i', dstFilm, '-frames:v', '1', posterPng],
      { stdio: 'ignore' },
    );
    await pngToWebp(
      posterPng,
      path.join(showcaseRoot, 'films', 'jungle-adventure-poster.webp'),
      ['-quality', '85'],
    );
    console.log('film', dstFilm);
  } else {
    console.warn('missing', srcFilm, '— run pnpm render:example first');
  }

  const smoke = path.join(root, 'render-output/smoke/film.mp4');
  const heroLoop = path.join(showcaseRoot, 'hero', 'hero-loop.mp4');
  const loopSrc = fs.existsSync(smoke) ? smoke : srcFilm;
  if (fs.existsSync(loopSrc)) {
    await run(
      'ffmpeg',
      [
        '-y',
        '-i',
        loopSrc,
        '-t',
        '2',
        '-vf',
        'scale=-2:720',
        '-c:v',
        'libx264',
        '-crf',
        '28',
        '-preset',
        'fast',
        '-an',
        '-movflags',
        '+faststart',
        heroLoop,
      ],
      { stdio: 'ignore' },
    );
    console.log('hero-loop', heroLoop);
  }
}

async function processWorkflowPngs() {
  const mappings = [
    [path.join(root, 'docs/media/dashboard.png'), 'dashboard.webp'],
    [path.join(root, 'docs/media/studio-viewport.png'), 'studio-viewport-docs.webp'],
  ];
  for (const [src, name] of mappings) {
    if (!fs.existsSync(src)) continue;
    const png = path.join(showcaseRoot, 'workflow', `_tmp_${name}.png`);
    fs.copyFileSync(src, png);
    await pngToWebp(png, path.join(showcaseRoot, 'workflow', name), ['-quality', '85']);
    console.log('workflow', name);
  }
}

function listOutputs() {
  const files = [];
  for (const d of dirs) {
    const dir = path.join(showcaseRoot, d);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).sort()) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isFile()) files.push(p);
    }
  }
  console.log('\n=== Showcase assets ===');
  let total = 0;
  for (const p of files) {
    const st = fs.statSync(p);
    total += st.size;
    const rel = path.relative(root, p);
    console.log(`${rel}\t${st.size} bytes`);
  }
  console.log(`Total: ${files.length} files, ${total} bytes`);
}

async function main() {
  console.log('Bundling character engine capture page…');
  await captureFromEngine();
  console.log('Capturing studio jungle viewport…');
  await captureStudioHero();
  console.log('Processing films and workflow…');
  await processVideos();
  await processWorkflowPngs();
  listOutputs();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});