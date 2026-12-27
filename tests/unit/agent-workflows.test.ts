import { describe, expect, it } from 'vitest';
import {
  listWorkflowDefinitions,
  getWorkflowDefinition,
} from '../../packages/mcp-server/src/agent/workflows.js';
import { buildCapabilityManifest } from '../../packages/mcp-server/src/agent/capabilities.js';
import { CLIENT_INTEGRATIONS } from '../../packages/mcp-server/src/agent/integrations.js';

describe('P006 agent workflows & capabilities', () => {
  it('lists 14 workflow definitions', () => {
    expect(listWorkflowDefinitions()).toHaveLength(14);
    expect(getWorkflowDefinition('create_film_from_story').executable).toBe(true);
  });

  it('builds versioned capability manifest with honest client matrix', () => {
    const manifest = buildCapabilityManifest({ toolCount: 121, promptCount: 28 });
    expect(manifest.manifestVersion).toBe('1.0.0');
    expect(manifest.toolCount).toBe(121);
    expect(manifest.longRunningOperations.renderJobs).toBe(true);
    const chatgpt = manifest.clients.find((c) => c.clientId === 'chatgpt');
    expect(chatgpt?.verifiedLive).toBe(false);
    const cursor = CLIENT_INTEGRATIONS.find((c) => c.clientId === 'cursor');
    expect(cursor?.mcpSupported).toBe(true);
    expect(JSON.stringify(cursor?.configExample)).not.toMatch(/sk-|xoxb-|BEGIN RSA/);
  });
});
