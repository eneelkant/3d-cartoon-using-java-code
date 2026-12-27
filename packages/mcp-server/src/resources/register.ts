import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { DEFAULT_APPEARANCES, listAnimationClips } from '@cartoon/character-engine';
import { checkSystemHealth } from '../jobs/validate-output.js';
import { jobStore } from '../store/job-store.js';
import { characterLibraryStore } from '../store/character-library-store.js';
import { projectRepo } from '../store/project-repo.js';
import { getWorkspaceRoot } from '../workspace.js';
import { TOOL_COUNT } from '../tools/register.js';
import { metricsSnapshot } from '../metrics.js';

function textContents(uri: string, data: unknown) {
  return {
    contents: [
      {
        uri,
        mimeType: 'application/json',
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

export function registerResources(server: McpServer): void {
  server.registerResource(
    'projects',
    'cartoon://projects',
    {
      title: 'Projects',
      description: 'List of animation projects in the workspace',
      mimeType: 'application/json',
    },
    async (uri) => {
      const projects = await projectRepo.list();
      return textContents(
        uri.href,
        projects.map((p) => ({
          id: p.metadata.id,
          name: p.metadata.name,
          updatedAt: p.metadata.updatedAt,
          sceneCount: p.scenes.length,
        })),
      );
    },
  );

  server.registerResource(
    'project',
    new ResourceTemplate('cartoon://projects/{projectId}', {
      list: undefined,
    }),
    {
      title: 'Project',
      description: 'Single project document (no credentials)',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const projectId = String(vars.projectId);
      const project = await projectRepo.require(projectId);
      return textContents(uri.href, project);
    },
  );

  server.registerResource(
    'project-storyboard',
    new ResourceTemplate('cartoon://projects/{projectId}/storyboard', {
      list: undefined,
    }),
    {
      title: 'Project storyboard',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const project = await projectRepo.require(String(vars.projectId));
      return textContents(uri.href, project.storyboard ?? null);
    },
  );

  server.registerResource(
    'project-scenes',
    new ResourceTemplate('cartoon://projects/{projectId}/scenes', {
      list: undefined,
    }),
    {
      title: 'Project scenes',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const project = await projectRepo.require(String(vars.projectId));
      return textContents(
        uri.href,
        project.scenes.map((s) => ({
          id: s.id,
          title: s.title,
          duration: s.duration,
          environment: s.environment,
          characterCount: s.characters.length,
        })),
      );
    },
  );

  server.registerResource(
    'characters',
    'cartoon://characters',
    {
      title: 'Character library',
      mimeType: 'application/json',
    },
    async (uri) => {
      const characters = await characterLibraryStore.list();
      return textContents(uri.href, {
        kinds: Object.keys(DEFAULT_APPEARANCES),
        characters: characters.map((c) => ({
          id: c.id,
          name: c.name,
          kind: c.kind,
          updatedAt: c.updatedAt,
        })),
      });
    },
  );

  server.registerResource(
    'character',
    new ResourceTemplate('cartoon://characters/{characterId}', {
      list: undefined,
    }),
    {
      title: 'Character definition',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const id = String(vars.characterId);
      const fromLib = await characterLibraryStore.get(id);
      if (fromLib) return textContents(uri.href, fromLib);
      const appearance = DEFAULT_APPEARANCES[id as keyof typeof DEFAULT_APPEARANCES];
      if (!appearance) throw new Error(`Unknown character: ${id}`);
      return textContents(uri.href, { kind: id, appearance });
    },
  );

  server.registerResource(
    'animations',
    'cartoon://animations',
    {
      title: 'Animation clip library',
      mimeType: 'application/json',
    },
    async (uri) => textContents(uri.href, { animations: listAnimationClips() }),
  );

  server.registerResource(
    'animation',
    new ResourceTemplate('cartoon://animations/{animationId}', {
      list: undefined,
    }),
    {
      title: 'Animation clip',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const animations = listAnimationClips();
      const clip = animations.find((a) => a.id === String(vars.animationId));
      if (!clip) throw new Error('Unknown animation');
      return textContents(uri.href, clip);
    },
  );

  server.registerResource(
    'render-job',
    new ResourceTemplate('cartoon://render-jobs/{jobId}', {
      list: undefined,
    }),
    {
      title: 'Render job',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const job = await jobStore.get(String(vars.jobId));
      if (!job) throw new Error('Job not found');
      return textContents(uri.href, job);
    },
  );

  server.registerResource(
    'system-capabilities',
    'cartoon://system/capabilities',
    {
      title: 'MCP capabilities',
      mimeType: 'application/json',
    },
    async (uri) =>
      textContents(uri.href, {
        name: '3d-cartoon-animator-pro',
        version: '0.1.0',
        protocol: 'MCP via @modelcontextprotocol/sdk@1.32.3',
        toolCount: TOOL_COUNT,
        transports: ['stdio', 'streamable-http'],
        workspace: getWorkspaceRoot(),
      }),
  );

  server.registerResource(
    'system-health',
    'cartoon://system/health',
    {
      title: 'System health',
      mimeType: 'application/json',
    },
    async (uri) => {
      const bins = await checkSystemHealth();
      return textContents(uri.href, {
        status: 'ok',
        ...bins,
        metrics: metricsSnapshot(),
        queueSize: await jobStore.countActive(),
      });
    },
  );
}

export const RESOURCE_STATIC_COUNT = 4;
export const RESOURCE_TEMPLATE_COUNT = 5;
