#!/usr/bin/env node
import { logError } from './logging.js';

async function main(): Promise<void> {
  const mode = process.argv.includes('--http')
    ? 'http'
    : (process.env.CARTOON_MCP_TRANSPORT ?? 'stdio');

  if (mode === 'http') {
    const { startMcpHttpCli } = await import('./http/server.js');
    await startMcpHttpCli();
    return;
  }

  const { startMcpStdio } = await import('./server.js');
  await startMcpStdio();
}

main().catch((error) => {
  logError('mcp_cli_fatal', {
    error: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});
