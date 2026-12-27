import fs from 'node:fs';
import path from 'node:path';

export function getDataRoot(workspace = process.env.CARTOON_WORKSPACE ?? process.cwd()): string {
  return path.resolve(workspace, 'data');
}

export function assertSafeRelativeKey(key: string): string {
  const normalized = key.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized.includes('..') || path.isAbsolute(normalized)) {
    throw new Error('Invalid storage key');
  }
  return normalized;
}

export async function ensureDir(dir: string): Promise<void> {
  await fs.promises.mkdir(dir, { recursive: true });
}
