# MCP Security

## Threat model

Every MCP tool argument and HTTP request body is untrusted. Agents must not gain arbitrary shell, filesystem, or credential access.

## Controls

| Control            | Implementation                                                          |
| ------------------ | ----------------------------------------------------------------------- |
| Input validation   | Zod schemas on every tool                                               |
| Workspace sandbox  | `assertSafePath` + symlink realpath checks                              |
| No arbitrary shell | Renderer spawned as allowlisted `node apps/renderer/dist/cli.js` only   |
| Render limits      | Max duration, concurrency, timeout, resolution caps via env             |
| Remote auth        | Bearer API token (timing-safe) or JWT (issuer/audience/JWKS)            |
| Scope check        | `cartoon:*` or `cartoon:tools`                                          |
| HTTP hardening     | Host validation, optional Origin allowlist, body size limit, rate limit |
| Logging redaction  | Tokens/secrets never logged                                             |
| Session ≠ auth     | MCP session IDs never grant access                                      |

## Environment

| Variable                                           | Purpose                                      |
| -------------------------------------------------- | -------------------------------------------- |
| `CARTOON_WORKSPACE`                                | Allowed root for project/render/export paths |
| `CARTOON_MCP_API_TOKEN`                            | Shared bearer for HTTP                       |
| `CARTOON_MCP_JWT_ISSUER` / `AUDIENCE` / `JWKS_URL` | Optional JWT validation                      |
| `CARTOON_MCP_ALLOWED_ORIGINS`                      | Comma-separated browser origins              |
| `CARTOON_MCP_ALLOWED_HOSTS`                        | Host header allowlist                        |
| `CARTOON_MCP_MAX_BODY_BYTES`                       | Request size                                 |
| `CARTOON_MCP_RATE_LIMIT_PER_MIN`                   | HTTP rate limit                              |
| `CARTOON_MCP_MAX_CONCURRENT_RENDERS`               | Worker concurrency                           |
| `CARTOON_MCP_MAX_RENDER_SECONDS`                   | Cap per job                                  |
| `CARTOON_MCP_MAX_WIDTH` / `HEIGHT`                 | Profile dimension gate (4K)                  |
| `CARTOON_MCP_MAX_RENDER_RETRIES`                   | Transient retry bound                        |
| `CARTOON_MCP_RENDER_TIMEOUT_MS`                    | Job / lease timeout                          |

## Local STDIO

Trusted local process. No network listener. Still sandboxed to `CARTOON_WORKSPACE`.

## Remote HTTP

Fail closed if neither API token nor JWT is configured. Prefer HTTPS termination at the proxy. Do not commit tokens.
