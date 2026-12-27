import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { handleTool, toolSchemas } from './tools.js';

const TOOL_DESCRIPTIONS: Record<keyof typeof toolSchemas, string> = {
  create_project: 'Create a new Cartoon Animator Pro project',
  generate_storyboard: 'Generate a storyboard and project from a natural-language prompt',
  create_scene: 'Add a scene to a project',
  add_character: 'Add a procedural character to a scene',
  update_character: 'Update character action or expression',
  configure_animation: 'Configure timeline animation settings',
  configure_camera: 'Configure scene camera',
  configure_lighting: 'Configure scene lighting',
  preview_scene: 'Validate and summarize a scene for preview',
  render_scene: 'Plan rendering for a single scene',
  render_animation: 'Plan rendering for the full animation',
  export_project: 'Export a project archive JSON into the workspace',
  inspect_render: 'Inspect captured frames and videos in an output directory',
};

export function createMcpServer(): Server {
  const server = new Server(
    { name: '3d-cartoon-animator-pro', version: '0.1.0' },
    { capabilities: { tools: {} } },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: (Object.keys(toolSchemas) as (keyof typeof toolSchemas)[]).map((name) => ({
      name,
      description: TOOL_DESCRIPTIONS[name],
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: true,
      },
    })),
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const name = request.params.name as keyof typeof toolSchemas;
    try {
      if (!(name in toolSchemas)) {
        throw new Error(`Unsupported tool: ${request.params.name}`);
      }
      const result = await handleTool(name, request.params.arguments ?? {});
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        isError: true,
        content: [{ type: 'text', text: JSON.stringify({ error: message }) }],
      };
    }
  });

  return server;
}

export async function startMcpStdio(): Promise<void> {
  const server = createMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
