import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const htmlSrc = path.resolve(root, '../src/render-page/index.html');
const dest = path.resolve(root, '../dist/render-page');
await fs.mkdir(dest, { recursive: true });
await fs.copyFile(htmlSrc, path.join(dest, 'index.html'));
console.log('Copied render-page HTML');
