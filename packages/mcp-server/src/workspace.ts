import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import { assertSafePath } from '@cartoon/rendering-engine';

export function getWorkspaceRoot(): string {
  const raw = process.env.CARTOON_WORKSPACE;
  // Node stringifies undefined assignments as "undefined" — treat as unset
  const root = !raw || raw === 'undefined' ? process.cwd() : raw;
  return path.resolve(root);
}

export function resolveWorkspacePath(...parts: string[]): string {
  const joined = path.join(...parts);
  const resolved = assertSafePath(getWorkspaceRoot(), joined);
  // Reject symlink escape: resolved real path must stay under workspace real path
  const rootReal = fs.existsSync(getWorkspaceRoot())
    ? fs.realpathSync(getWorkspaceRoot())
    : getWorkspaceRoot();
  if (fs.existsSync(resolved)) {
    const real = fs.realpathSync(resolved);
    if (real !== rootReal && !real.startsWith(rootReal + path.sep)) {
      throw new Error(`Symlink escapes workspace: ${joined}`);
    }
  }
  return resolved;
}

export async function ensureDir(dir: string): Promise<void> {
  await fsPromises.mkdir(dir, { recursive: true });
}

export function dataDir(...parts: string[]): string {
  return resolveWorkspacePath('data', ...parts);
}
