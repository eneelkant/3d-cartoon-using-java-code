import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('mcp streamable http', () => {
  let workspace: string;
  let prevWorkspace: string | undefined;
  let prevToken: string | undefined;
  let close: (() => Promise<void>) | undefined;
  let baseUrl: string;

  beforeEach(async () => {
    workspace = await fs.mkdtemp(path.join(os.tmpdir(), 'cartoon-mcp-http-'));
    prevWorkspace = process.env.CARTOON_WORKSPACE;
    prevToken = process.env.CARTOON_MCP_API_TOKEN;
    process.env.CARTOON_WORKSPACE = workspace;
    process.env.CARTOON_MCP_API_TOKEN = 'test-http-token';
    process.env.CARTOON_MCP_HOST = '127.0.0.1';
    process.env.CARTOON_MCP_PORT = '0';

    const { startMcpHttp } = await import('../../packages/mcp-server/src/http/server.js');
    const started = await startMcpHttp({ host: '127.0.0.1', port: 0, mode: 'stateless' });
    close = started.close;
    const address = started.server.address();
    if (!address || typeof address === 'string') throw new Error('no port');
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterEach(async () => {
    if (close) await close();
    if (prevWorkspace === undefined) delete process.env.CARTOON_WORKSPACE;
    else process.env.CARTOON_WORKSPACE = prevWorkspace;
    if (prevToken === undefined) delete process.env.CARTOON_MCP_API_TOKEN;
    else process.env.CARTOON_MCP_API_TOKEN = prevToken;
    await fs.rm(workspace, { recursive: true, force: true });
  });

  it('rejects missing token', async () => {
    const res = await fetch(`${baseUrl}/mcp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
    });
    expect(res.status).toBe(401);
  });

  it('accepts authenticated client and lists tools', async () => {
    const client = new Client({ name: 'http-test', version: '0.0.1' });
    const transport = new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`), {
      requestInit: {
        headers: { Authorization: 'Bearer test-http-token' },
      },
    });
    await client.connect(transport);
    const tools = await client.listTools();
    expect(tools.tools.some((t) => t.name === 'cartoon_list_projects')).toBe(true);
    await client.close();
  });

  it('serves health without auth', async () => {
    const res = await fetch(`${baseUrl}/health`);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { status: string };
    expect(body.status).toBe('ok');
  });
});
