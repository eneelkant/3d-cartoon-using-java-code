import { afterEach, describe, expect, it } from 'vitest';
import { authenticateBearer, requireScope } from '../../packages/mcp-server/src/auth/bearer.js';

describe('mcp bearer auth', () => {
  const tokenPrev = process.env.CARTOON_MCP_API_TOKEN;
  const issuerPrev = process.env.CARTOON_MCP_JWT_ISSUER;

  afterEach(() => {
    if (tokenPrev === undefined) delete process.env.CARTOON_MCP_API_TOKEN;
    else process.env.CARTOON_MCP_API_TOKEN = tokenPrev;
    if (issuerPrev === undefined) delete process.env.CARTOON_MCP_JWT_ISSUER;
    else process.env.CARTOON_MCP_JWT_ISSUER = issuerPrev;
  });

  it('rejects missing bearer', async () => {
    process.env.CARTOON_MCP_API_TOKEN = 'secret-token-value';
    const result = await authenticateBearer(undefined);
    expect(result.ok).toBe(false);
  });

  it('accepts matching api token', async () => {
    process.env.CARTOON_MCP_API_TOKEN = 'secret-token-value';
    delete process.env.CARTOON_MCP_JWT_ISSUER;
    const result = await authenticateBearer('Bearer secret-token-value');
    expect(result.ok).toBe(true);
    expect(requireScope(result, 'cartoon:tools')).toBe(true);
  });

  it('rejects wrong token', async () => {
    process.env.CARTOON_MCP_API_TOKEN = 'secret-token-value';
    const result = await authenticateBearer('Bearer other');
    expect(result.ok).toBe(false);
  });

  it('fails closed when auth unconfigured', async () => {
    delete process.env.CARTOON_MCP_API_TOKEN;
    delete process.env.CARTOON_MCP_JWT_ISSUER;
    const result = await authenticateBearer('Bearer anything');
    expect(result.ok).toBe(false);
    expect(result.error).toBe('server_auth_unconfigured');
  });
});
