import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('mcp workspace security', () => {
  let workspace: string;
  let prev: string | undefined;

  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-mcp-ws-'));
    prev = process.env.CARTOON_WORKSPACE;
    process.env.CARTOON_WORKSPACE = workspace;
  });

  afterEach(async () => {
    if (prev === undefined) delete process.env.CARTOON_WORKSPACE;
    else process.env.CARTOON_WORKSPACE = prev;
    await fs.rm(workspace, { recursive: true, force: true });
  });

  it('rejects path traversal', async () => {
    const { resolveWorkspacePath } = await import('../../packages/mcp-server/src/workspace.js');
    expect(() => resolveWorkspacePath('..', 'etc', 'passwd')).toThrow();
  });

  it('allows paths inside workspace', async () => {
    const { resolveWorkspacePath, ensureDir } = await import(
      '../../packages/mcp-server/src/workspace.js'
    );
    const dir = resolveWorkspacePath('data', 'projects');
    await ensureDir(dir);
    expect(dir.startsWith(workspace)).toBe(true);
  });
});
