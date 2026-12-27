import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { DEFAULT_APPEARANCES, listAnimationClips } from '@cartoon/character-engine';
import { listProductionProfiles } from '@cartoon/rendering-engine';
import { buildCapabilityManifest } from '../agent/capabilities.js';
import { integrationStatus } from '../agent/integrations.js';
import { checkSystemHealth } from '../jobs/validate-output.js';
import { workerSystemStatus } from '../jobs/workers.js';
import { artifactStore } from '../store/artifact-store.js';
import { jobStore } from '../store/job-store.js';
import { workflowStore } from '../store/workflow-store.js';
import { characterLibraryStore } from '../store/character-library-store.js';
import { projectRepo } from '../store/project-repo.js';
import { TOOL_COUNT } from '../tools/register.js';
import { PROMPT_COUNT } from '../prompts/register.js';
import { metricsSnapshot } from '../metrics.js';
import { LIMITS } from '../limits.js';
import * as agentHandlers from '../tools/handlers.js';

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
    'render-jobs',
    'cartoon://render-jobs',
    {
      title: 'Render jobs',
      description: 'Recent production render jobs',
      mimeType: 'application/json',
    },
    async (uri) => {
      const jobs = await jobStore.list(50);
      return textContents(uri.href, { jobs });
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
    'render-profiles',
    'cartoon://render-profiles',
    {
      title: 'Render profiles',
      description: 'Production render profiles with host limit notes',
      mimeType: 'application/json',
    },
    async (uri) =>
      textContents(uri.href, {
        profiles: listProductionProfiles(),
        hostLimits: { maxWidth: LIMITS.maxWidth, maxHeight: LIMITS.maxHeight },
        note: 'ultra/4K is hardware-dependent and refused when above host limits.',
      }),
  );

  server.registerResource(
    'render-workers',
    'cartoon://render-workers',
    {
      title: 'Render workers',
      description: 'Local worker registry (remote workers are not implemented)',
      mimeType: 'application/json',
    },
    async (uri) => textContents(uri.href, workerSystemStatus()),
  );

  server.registerResource(
    'render-artifacts',
    'cartoon://render-artifacts',
    {
      title: 'Render artifacts',
      mimeType: 'application/json',
    },
    async (uri) => textContents(uri.href, { artifacts: await artifactStore.list({ limit: 100 }) }),
  );

  server.registerResource(
    'render-artifact',
    new ResourceTemplate('cartoon://render-artifacts/{artifactId}', {
      list: undefined,
    }),
    {
      title: 'Render artifact',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const artifact = await artifactStore.get(String(vars.artifactId));
      if (!artifact) throw new Error('Artifact not found');
      return textContents(uri.href, artifact);
    },
  );

  server.registerResource(
    'films',
    'cartoon://films',
    {
      title: 'Films',
      description: 'Film Director projects',
      mimeType: 'application/json',
    },
    async (uri) => {
      const projects = await projectRepo.list();
      return textContents(
        uri.href,
        projects
          .filter((p) => p.film || p.metadata.tags?.includes('film-director'))
          .map((p) => ({
            id: p.metadata.id,
            name: p.metadata.name,
            genre: p.film?.genre,
            sceneCount: p.scenes.length,
            duration: p.timeline.duration,
          })),
      );
    },
  );

  server.registerResource(
    'film',
    new ResourceTemplate('cartoon://films/{projectId}', { list: undefined }),
    {
      title: 'Film',
      description: 'Single film project document',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const project = await projectRepo.require(String(vars.projectId));
      return textContents(uri.href, project);
    },
  );

  server.registerResource(
    'film-storyboard',
    new ResourceTemplate('cartoon://films/{projectId}/storyboard', { list: undefined }),
    {
      title: 'Film storyboard',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const project = await projectRepo.require(String(vars.projectId));
      return textContents(uri.href, project.storyboard ?? null);
    },
  );

  server.registerResource(
    'film-scene',
    new ResourceTemplate('cartoon://films/{projectId}/scenes/{sceneId}', { list: undefined }),
    {
      title: 'Film scene',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const project = await projectRepo.require(String(vars.projectId));
      const scene = project.scenes.find((s) => s.id === String(vars.sceneId));
      if (!scene) throw new Error('Scene not found');
      return textContents(uri.href, scene);
    },
  );

  server.registerResource(
    'film-shot',
    new ResourceTemplate('cartoon://films/{projectId}/scenes/{sceneId}/shots/{shotId}', {
      list: undefined,
    }),
    {
      title: 'Film shot',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const project = await projectRepo.require(String(vars.projectId));
      const scene = project.scenes.find((s) => s.id === String(vars.sceneId));
      if (!scene) throw new Error('Scene not found');
      const shot = scene.shots.find((s) => s.id === String(vars.shotId));
      if (!shot) throw new Error('Shot not found');
      return textContents(uri.href, shot);
    },
  );

  server.registerResource(
    'project-audio',
    new ResourceTemplate('cartoon://projects/{projectId}/audio', {
      list: undefined,
    }),
    {
      title: 'Project audio production',
      description: 'Dialogue, voice profiles, clips, tracks, mix settings',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const project = await projectRepo.require(String(vars.projectId));
      return textContents(uri.href, project.audio);
    },
  );

  server.registerResource(
    'project-dialogue',
    new ResourceTemplate('cartoon://projects/{projectId}/dialogue', {
      list: undefined,
    }),
    {
      title: 'Project dialogue',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const project = await projectRepo.require(String(vars.projectId));
      return textContents(uri.href, project.audio?.dialogue ?? []);
    },
  );

  server.registerResource(
    'project-voice-profiles',
    new ResourceTemplate('cartoon://projects/{projectId}/voice-profiles', {
      list: undefined,
    }),
    {
      title: 'Voice profiles',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const project = await projectRepo.require(String(vars.projectId));
      return textContents(uri.href, project.audio?.voiceProfiles ?? []);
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
      textContents(
        uri.href,
        buildCapabilityManifest({ toolCount: TOOL_COUNT, promptCount: PROMPT_COUNT }),
      ),
  );

  server.registerResource(
    'system-integrations',
    'cartoon://system/integrations',
    {
      title: 'Agent client integrations',
      description: 'Honest per-client transport matrix (no secrets)',
      mimeType: 'application/json',
    },
    async (uri) => textContents(uri.href, integrationStatus()),
  );

  server.registerResource(
    'project-context',
    new ResourceTemplate('cartoon://projects/{projectId}/context', { list: undefined }),
    {
      title: 'Compact project context',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const ctx = await agentHandlers.cartoonAgentProjectContext({
        projectId: String(vars.projectId),
      });
      return textContents(uri.href, ctx.context);
    },
  );

  server.registerResource(
    'job-status',
    new ResourceTemplate('cartoon://jobs/{jobId}/status', { list: undefined }),
    {
      title: 'Render or workflow job status',
      mimeType: 'application/json',
    },
    async (uri, vars) => {
      const id = String(vars.jobId);
      const renderJob = await jobStore.get(id);
      if (renderJob) return textContents(uri.href, { kind: 'render', job: renderJob });
      const wf = await workflowStore.get(id);
      if (wf) return textContents(uri.href, { kind: 'workflow', run: wf });
      throw new Error('Job not found');
    },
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

export const RESOURCE_STATIC_COUNT = 10;
export const RESOURCE_TEMPLATE_COUNT = 15;
