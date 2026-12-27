#!/usr/bin/env node
/**
 * Generate original character stills via Playwright + Vite studio capture route.
 * Assets are produced from our procedural engine only.
 */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'apps/studio/public/showcase/characters');
const exprDir = path.join(root, 'apps/studio/public/showcase/expressions');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(exprDir, { recursive: true });

const PRESETS = [
  'preset_elephant',
  'preset_monkey',
  'preset_bear',
  'preset_giraffe',
  'preset_gorilla',
  'preset_lion',
  'preset_rabbit',
  'preset_fantasy',
];

const EXPR = ['happy', 'surprised', 'laughing', 'sad'];

async function waitForServer(url, ms = 60000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 404) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('Vite server did not start');
}

const vite = spawn(
  'pnpm',
  ['--filter', '@cartoon/studio', 'exec', 'vite', '--host', '127.0.0.1', '--port', '5199'],
  { cwd: root, stdio: 'pipe', env: { ...process.env, BASE_URL: '/' } },
);

try {
  await waitForServer('http://127.0.0.1:5199/');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 900, height: 700 } });

  // Capture page: inject via evaluate using dynamic import from vite aliases won't work.
  // Use Character Studio UI instead.
  await page.goto('http://127.0.0.1:5199/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Character Studio' }).click();
  await page.waitForTimeout(800);

  // Ensure presets exist — Character Studio seeds elephant/monkey/bear/giraffe/gorilla
  for (const preset of PRESETS) {
    const label = preset.replace('preset_', '');
    // Click preset buttons if present
    const btn = page.getByRole('button', { name: new RegExp(label, 'i') }).first();
    if (await btn.count()) {
      await btn.click();
      await page.waitForTimeout(600);
    }
  }

  // Screenshot main canvas for each listed character card
  const cards = page.locator('[data-character-id], .character-card, button').filter({ hasText: /Ellie|Miko|Bruno|Gigi|Goro|Leo|Ruby|Spark|Elephant|Monkey|Bear|Giraffe|Gorilla|Lion|Rabbit|Fantasy/i });
  const canvas = page.locator('canvas').first();
  await canvas.waitFor({ state: 'visible', timeout: 15000 });

  const names = ['elephant', 'monkey', 'bear', 'giraffe', 'gorilla', 'lion', 'rabbit', 'fantasy'];
  for (const name of names) {
    const pick = page.getByText(new RegExp(name, 'i')).first();
    if (await pick.count()) {
      await pick.click().catch(() => undefined);
      await page.waitForTimeout(700);
    }
    const png = path.join(outDir, `${name}.png`);
    await canvas.screenshot({ path: png });
    // Convert via ffmpeg
    const webp = path.join(outDir, `${name}.webp`);
    await new Promise((resolve, reject) => {
      const ff = spawn('ffmpeg', ['-y', '-i', png, webp], { stdio: 'ignore' });
      ff.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('ffmpeg fail'))));
    });
    fs.unlinkSync(png);
    console.log('wrote', webp);
  }

  // Expressions on elephant
  const elephant = page.getByText(/Ellie|elephant/i).first();
  if (await elephant.count()) await elephant.click();
  for (const expr of EXPR) {
    const ebtn = page.getByRole('button', { name: new RegExp(`^${expr}$`, 'i') }).or(page.getByText(new RegExp(`^${expr}$`, 'i'))).first();
    if (await ebtn.count()) {
      await ebtn.click().catch(() => undefined);
      await page.waitForTimeout(500);
    }
    const png = path.join(exprDir, `elephant-${expr === 'laughing' ? 'laugh' : expr}.png`);
    await canvas.screenshot({ path: png });
    const webp = png.replace(/\.png$/, '.webp');
    await new Promise((resolve, reject) => {
      const ff = spawn('ffmpeg', ['-y', '-i', png, webp], { stdio: 'ignore' });
      ff.on('exit', (code) => (code === 0 ? resolve() : reject(new Error('ffmpeg fail'))));
    });
    fs.unlinkSync(png);
    console.log('wrote', webp);
  }

  await browser.close();
} finally {
  vite.kill('SIGTERM');
}
