import { timingSafeEqual } from 'node:crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';

export interface AuthResult {
  ok: boolean;
  subject?: string;
  scopes?: string[];
  error?: string;
}

function safeEqualString(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return timingSafeEqual(ab, bb);
}

/**
 * Remote HTTP auth:
 * 1) Shared API token via CARTOON_MCP_API_TOKEN (Authorization: Bearer <token>)
 * 2) Optional JWT via CARTOON_MCP_JWT_ISSUER + CARTOON_MCP_JWT_AUDIENCE (+ JWKS URL)
 *
 * Session IDs are never treated as authentication.
 */
export async function authenticateBearer(header: string | undefined): Promise<AuthResult> {
  if (!header?.startsWith('Bearer ')) {
    return { ok: false, error: 'missing_bearer' };
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) return { ok: false, error: 'empty_token' };

  const apiToken = process.env.CARTOON_MCP_API_TOKEN;
  if (apiToken && safeEqualString(token, apiToken)) {
    return { ok: true, subject: 'api-token', scopes: ['cartoon:*'] };
  }

  const issuer = process.env.CARTOON_MCP_JWT_ISSUER;
  const audience = process.env.CARTOON_MCP_JWT_AUDIENCE;
  const jwksUrl = process.env.CARTOON_MCP_JWT_JWKS_URL;
  if (issuer && audience && jwksUrl) {
    try {
      const jwks = createRemoteJWKSet(new URL(jwksUrl));
      const { payload } = await jwtVerify(token, jwks, { issuer, audience });
      const scopes =
        typeof payload.scope === 'string'
          ? payload.scope.split(' ')
          : Array.isArray(payload.scp)
            ? payload.scp.map(String)
            : ['cartoon:*'];
      return {
        ok: true,
        subject: String(payload.sub ?? 'jwt'),
        scopes,
      };
    } catch {
      return { ok: false, error: 'invalid_jwt' };
    }
  }

  if (!apiToken && !issuer) {
    return { ok: false, error: 'server_auth_unconfigured' };
  }
  return { ok: false, error: 'invalid_token' };
}

export function requireScope(auth: AuthResult, needed: string): boolean {
  if (!auth.ok) return false;
  const scopes = auth.scopes ?? [];
  return scopes.includes('cartoon:*') || scopes.includes(needed);
}
