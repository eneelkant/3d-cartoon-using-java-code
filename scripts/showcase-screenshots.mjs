import { chromium } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';

const base = process.env.SHOWCASE_URL || 'http://127.0.0.1:4173/3d-cartoon-using-java-code/';
const out = process.env.SHOWCASE_OUT || '/opt/cursor/artifacts';
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();

async function shot(name, width, height, hash = '', fullPage = false) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base.replace(/\/?$/, '/') + hash.replace(/^\//, ''), {
    waitUntil: 'networkidle',
    timeout: 60000,
  });
  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(out, name), fullPage });
  await page.close();
  console.log('saved', name, errors.length ? `errors=${errors.join('; ')}` : 'ok');
}

await shot('showcase-desktop-hero.png', 1440, 900, '#home');
await shot('showcase-desktop-characters.png', 1440, 900, '#characters');
await shot('showcase-desktop-films.png', 1440, 900, '#films');
await shot('showcase-desktop-viewer.png', 1440, 900, '#viewer');
await shot('showcase-desktop-fullpage.png', 1440, 900, '', true);
await shot('showcase-mobile-home.png', 390, 844, '#home');

await browser.close();
