import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createMcpServer } from '../../packages/mcp-server/src/server.js';
import { jobStore } from '../../packages/mcp-server/src/store/job-store.js';

describe('mcp protocol (in-memory)', () => {
  let workspace: string;
  let prev: string | undefined;

  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-mcp-proto-'));
    prev = process.env.CARTOON_WORKSPACE;
    process.env.CARTOON_WORKSPACE = workspace;
  });

  afterEach(async () => {
    await jobStore.close();
    if (prev === undefined) delete process.env.CARTOON_WORKSPACE;
    else process.env.CARTOON_WORKSPACE = prev;
    await fs.rm(workspace, { recursive: true, force: true });
  });

  async function connectClient() {
    const server = createMcpServer();
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: 'test-client', version: '0.0.1' });
    await server.connect(serverTransport);
    await client.connect(clientTransport);
    return { client, server };
  }

  it('lists tools, resources, prompts and executes a tool', async () => {
    const { client, server } = await connectClient();
    const tools = await client.listTools();
    expect(tools.tools.some((t) => t.name === 'cartoon_create_project')).toBe(true);
    expect(tools.tools.length).toBeGreaterThanOrEqual(40);

    const resources = await client.listResources();
    expect(resources.resources.some((r) => r.uri === 'cartoon://system/health')).toBe(true);

    const prompts = await client.listPrompts();
    expect(prompts.prompts.some((p) => p.name === 'cartoon_create_short_film')).toBe(true);

    const result = await client.callTool({
      name: 'cartoon_create_project',
      arguments: { name: 'Protocol Demo' },
    });
    expect(result.isError).toBeFalsy();
    const text = (result.content as Array<{ type: string; text?: string }>)[0]?.text ?? '';
    expect(text).toContain('projectId');

    await client.close();
    await server.close();
  });

  it('reads system capabilities resource', async () => {
    const { client, server } = await connectClient();
    const read = await client.readResource({ uri: 'cartoon://system/capabilities' });
    const body = read.contents[0];
    expect(body && 'text' in body ? body.text : '').toContain('toolCount');
    await client.close();
    await server.close();
  });
});
