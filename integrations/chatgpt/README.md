# ChatGPT / Codex MCP integration

## Status: PARTIALLY COMPLETE — configuration depends on OpenAI product surface; not fully end-to-end tested in this repository against ChatGPT web

## Distinction

| Surface | Typical MCP access |
|---|---|
| **ChatGPT web** | May require Connectors / remote MCP with HTTPS + OAuth or vendor-specific auth — verify current OpenAI docs |
| **Codex / CLI coding agents** | Often local STDIO or documented MCP server config — verify current Codex docs |

Do **not** assume ChatGPT web and Codex share one config file format.

## Recommended path for this repo

1. Prefer **local STDIO** via a coding agent that embeds MCP (Cursor/Claude/Codex CLI) using the same command as Cursor:

```json
{
  "command": "pnpm",
  "args": ["--filter", "@cartoon/mcp-server", "start"],
  "env": {
    "CARTOON_WORKSPACE": "/absolute/path/to/repo",
    "CARTOON_REPO_ROOT": "/absolute/path/to/repo"
  }
}
```

2. For **remote** endpoints, run Streamable HTTP with bearer token and HTTPS:

```bash
CARTOON_MCP_API_TOKEN=... pnpm --filter @cartoon/mcp-server start -- --http
```

Authenticate with `Authorization: Bearer <token>`. Never treat session IDs as credentials.

## Auth

- API bearer token (`CARTOON_MCP_API_TOKEN`) for shared-secret deployments
- Optional JWT via issuer/audience/JWKS env vars for IdP-backed deployments

## Verification

Until OpenAI’s current MCP connector docs are exercised in CI, mark ChatGPT web as **compatibility verified to supported extent only** (docs + HTTP protocol tests in-repo).
