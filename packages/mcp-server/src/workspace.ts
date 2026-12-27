import fs from 'node:fs/promises';
import path from 'node:path';
import { assertSafePath } from '@cartoon/rendering-engine';

export function getWorkspaceRoot(): string {
  const root = process.env.CARTOON_WORKSPACE ?? process.cwd();
  return path.resolve(root);
}

export function resolveWorkspacePath(...parts: string[]): string {
  return assertSafePath(getWorkspaceRoot(), path.join(...parts));
}

export async function ensureDir(dir: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
}
