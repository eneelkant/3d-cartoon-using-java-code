import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

const repoRoot = path.resolve(__dirname, '../..');
const cliPath = path.join(repoRoot, 'packages/mcp-server/dist/cli.js');

describe('mcp stdio transport', () => {
  let workspace: string;

  beforeAll(async () => {
    await fs.access(cliPath);
  });

  afterEach(async () => {
    if (workspace) await fs.rm(workspace, { recursive: true, force: true });
  });

  it('speaks JSON-RPC over stdio and lists tools', async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-mcp-stdio-'));
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [cliPath],
      env: {
        ...process.env,
        CARTOON_WORKSPACE: workspace,
        CARTOON_REPO_ROOT: repoRoot,
      },
      stderr: 'pipe',
    });
    const client = new Client({ name: 'stdio-test', version: '0.0.1' });
    await client.connect(transport);
    const tools = await client.listTools();
    expect(tools.tools.some((t) => t.name === 'cartoon_create_project')).toBe(true);
    const created = await client.callTool({
      name: 'cartoon_create_project',
      arguments: { name: 'Stdio Project' },
    });
    expect(created.isError).toBeFalsy();
    await client.close();
  }, 30_000);
});
