import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { logInfo } from './logging.js';
import { registerPrompts } from './prompts/register.js';
import { registerResources } from './resources/register.js';
import { registerTools } from './tools/register.js';
import { PACKAGE_NAME, PACKAGE_VERSION } from './version.js';
import { projectRepo } from './store/project-repo.js';
import { jobStore } from './store/job-store.js';

export function createMcpServer(): McpServer {
  const server = new McpServer(
    { name: PACKAGE_NAME, version: PACKAGE_VERSION },
    {
      capabilities: {
        tools: {},
        resources: {},
        prompts: {},
        logging: {},
      },
    },
  );

  registerTools(server);
  registerResources(server);
  registerPrompts(server);

  return server;
}

export async function startMcpStdio(): Promise<void> {
  await projectRepo.init();
  await jobStore.init();
  const server = createMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  logInfo('stdio_mcp_ready', { name: PACKAGE_NAME, version: PACKAGE_VERSION });

  const shutdown = async () => {
    logInfo('stdio_mcp_shutdown', {});
    await server.close();
    await jobStore.close();
    process.exit(0);
  };
  process.once('SIGINT', () => void shutdown());
  process.once('SIGTERM', () => void shutdown());
}
