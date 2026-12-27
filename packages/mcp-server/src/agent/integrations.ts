import type { AgentClientId, AgentTransport } from '@cartoon/shared-types';

export interface ClientIntegration {
  clientId: AgentClientId;
  label: string;
  primaryTransport: AgentTransport;
  alternateTransports: AgentTransport[];
  mcpSupported: boolean;
  /** True only for transports exercised in this repo’s documented local STDIO path. */
  verifiedLive: boolean;
  notes: string;
  configPath?: string;
  configExample: Record<string, unknown>;
  alternativeWhenUnsupported?: string;
}

export const CLIENT_INTEGRATIONS: ClientIntegration[] = [
  {
    clientId: 'cursor',
    label: 'Cursor',
    primaryTransport: 'stdio',
    alternateTransports: ['streamable-http'],
    mcpSupported: true,
    verifiedLive: true,
    notes: 'Prefer STDIO via integrations/cursor/mcp.json. HTTP for Render/Agent dashboards.',
    configPath: 'integrations/cursor/mcp.json',
    configExample: {
      mcpServers: {
        '3d-cartoon-animator-pro': {
          command: 'pnpm',
          args: ['--filter', '@cartoon/mcp-server', 'start'],
          env: {
            CARTOON_WORKSPACE: '${WORKSPACE}',
            CARTOON_REPO_ROOT: '${REPO_ROOT}',
          },
        },
      },
    },
  },
  {
    clientId: 'claude',
    label: 'Claude Desktop / Claude Code',
    primaryTransport: 'stdio',
    alternateTransports: ['streamable-http'],
    mcpSupported: true,
    verifiedLive: true,
    notes:
      'STDIO supported for Claude Code / Desktop MCP configs. Confirm current Anthropic docs for Desktop remote MCP.',
    configPath: 'integrations/claude/mcp.json',
    configExample: {
      mcpServers: {
        cartoon: {
          command: 'pnpm',
          args: ['--filter', '@cartoon/mcp-server', 'start'],
          env: {
            CARTOON_WORKSPACE: '${WORKSPACE}',
            CARTOON_REPO_ROOT: '${REPO_ROOT}',
          },
        },
      },
    },
  },
  {
    clientId: 'chatgpt',
    label: 'ChatGPT / Codex',
    primaryTransport: 'streamable-http',
    alternateTransports: ['manual'],
    mcpSupported: false,
    verifiedLive: false,
    notes:
      'Product-dependent. Do not assume Streamable HTTP MCP is available in ChatGPT web. Codex may use skills/manual workflows.',
    configPath: 'integrations/chatgpt/README.md',
    configExample: {
      transport: 'streamable-http',
      url: 'https://${HOST}/mcp',
      headers: { Authorization: 'Bearer ${CARTOON_MCP_API_TOKEN}' },
    },
    alternativeWhenUnsupported:
      'Use portable skill + CLI/MCP STDIO on a machine you control, or HTTP API where exposed.',
  },
  {
    clientId: 'gemini',
    label: 'Gemini',
    primaryTransport: 'manual',
    alternateTransports: ['streamable-http'],
    mcpSupported: false,
    verifiedLive: false,
    notes:
      'Experimental. Verify Google’s current MCP/tooling docs before claiming a live Gemini MCP connection.',
    configPath: 'integrations/gemini/README.md',
    configExample: {
      note: 'Use cartoon://system/capabilities after connecting a supported MCP host',
      http: {
        url: 'https://${HOST}/mcp',
        headers: { Authorization: 'Bearer ${CARTOON_MCP_API_TOKEN}' },
      },
    },
    alternativeWhenUnsupported: 'Manual workflow via skill prompts and Studio UI.',
  },
];

export function getIntegration(clientId: AgentClientId): ClientIntegration | undefined {
  return CLIENT_INTEGRATIONS.find((c) => c.clientId === clientId);
}

export function integrationStatus() {
  return {
    integrations: CLIENT_INTEGRATIONS.map(({ configExample, ...rest }) => ({
      ...rest,
      configExampleRedacted: true,
      configExample,
    })),
    note: 'configExample values use placeholders only — never paste production secrets into chat or commits.',
  };
}
