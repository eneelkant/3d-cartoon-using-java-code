import type { AgentClientCompatibility } from '@cartoon/shared-types';
import { AgentCapabilityManifestVersion } from '@cartoon/shared-types';
import { LIMITS } from '../limits.js';
import { PACKAGE_VERSION } from '../version.js';
import { listWorkflowDefinitions } from './workflows.js';
import { CLIENT_INTEGRATIONS } from './integrations.js';
import { getWorkspaceRoot } from '../workspace.js';

/** Avoid importing tools/register (circular with handlers). Keep in sync with TOOL_COUNT / PROMPT_COUNT. */
export const AGENT_MANIFEST_TOOL_COUNT = 121;
export const AGENT_MANIFEST_PROMPT_COUNT = 28;

export const CAPABILITY_RESOURCE_URIS = [
  'cartoon://projects',
  'cartoon://projects/{projectId}',
  'cartoon://projects/{projectId}/context',
  'cartoon://system/capabilities',
  'cartoon://system/integrations',
  'cartoon://system/health',
  'cartoon://jobs/{jobId}/status',
  'cartoon://render-jobs',
  'cartoon://render-jobs/{jobId}',
  'cartoon://render-profiles',
  'cartoon://render-workers',
  'cartoon://render-artifacts',
] as const;

export function buildCapabilityManifest(options?: { toolCount?: number; promptCount?: number }) {
  const clients: AgentClientCompatibility[] = CLIENT_INTEGRATIONS.map((c) => ({
    clientId: c.clientId,
    label: c.label,
    primaryTransport: c.primaryTransport,
    alternateTransports: c.alternateTransports,
    mcpSupported: c.mcpSupported,
    verifiedLive: c.verifiedLive,
    notes: c.notes,
    configPath: c.configPath,
  }));

  return {
    manifestVersion: AgentCapabilityManifestVersion,
    name: '3d-cartoon-animator-pro',
    version: PACKAGE_VERSION,
    protocol: 'MCP via @modelcontextprotocol/sdk@1.32.3',
    toolCount: options?.toolCount ?? AGENT_MANIFEST_TOOL_COUNT,
    promptCount: options?.promptCount ?? AGENT_MANIFEST_PROMPT_COUNT,
    resourceUris: [...CAPABILITY_RESOURCE_URIS],
    transports: ['stdio', 'streamable-http'] as const,
    authentication: {
      stdio: 'local process; workspace sandbox via CARTOON_WORKSPACE',
      http: 'Bearer API token (CARTOON_MCP_API_TOKEN) or JWT; scope cartoon:tools required',
      secretsInClientConfig: false,
    },
    longRunningOperations: {
      renderJobs: true,
      workflowRuns: true,
      pollTools: ['cartoon_render_get', 'cartoon_agent_workflow_status', 'cartoon_get_render_job'],
      pollGuidance:
        'Poll every 2–5s until status is completed|failed|cancelled. Jobs and workflow runs persist across sessions.',
    },
    workflows: listWorkflowDefinitions().map((w) => ({
      id: w.id,
      label: w.label,
      description: w.description,
    })),
    clients,
    workspace: getWorkspaceRoot(),
    rendering: {
      localWorkers: true,
      remoteWorkers: false,
      profiles: ['preview', 'standard', 'high', 'ultra'],
      maxConcurrentRenders: LIMITS.maxConcurrentRenders,
      maxWidth: LIMITS.maxWidth,
      maxHeight: LIMITS.maxHeight,
    },
    audio: {
      ttsProvider: 'espeak-ng',
      lipSync:
        'approximate text-duration visemes (phoneme-accurate when alignment adapter configured)',
    },
  };
}
