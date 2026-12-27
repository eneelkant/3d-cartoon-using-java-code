# 3D Cartoon Animator Pro — MCP Server

Production MCP server (`@cartoon/mcp-server`) that lets AI coding agents control the animation platform through tools, resources, and prompts.

## Architecture

```
AI Client (Cursor / Claude Code / Codex / Gemini)
        │
        ├─ STDIO ──────────────────────────────┐
        └─ Streamable HTTP (+ Bearer/JWT) ─────┤
                                               ▼
                                    McpServer (sdk 1.32.3)
                                               │
                    ┌──────────────────────────┼──────────────────────────┐
                    ▼                          ▼                          ▼
                 Tools                    Resources                    Prompts
                    │                          │
                    ▼                          ▼
             ProjectRepository          cartoon:// URIs
             (disk JSON)                       │
                    │                          ▼
                    └──────────► RenderService → SQLite jobs → allowlisted renderer CLI → FFmpeg/ffprobe
```

## Quick start (STDIO)

```bash
pnpm install
pnpm --filter @cartoon/mcp-server build
CARTOON_WORKSPACE="$(pwd)" CARTOON_REPO_ROOT="$(pwd)" pnpm --filter @cartoon/mcp-server start
```

Configure clients using `integrations/cursor/mcp.json` or `integrations/claude/mcp.json` (replace absolute paths).

## Remote HTTP

```bash
export CARTOON_MCP_API_TOKEN="$(openssl rand -hex 32)"
export CARTOON_WORKSPACE="$(pwd)"
export CARTOON_REPO_ROOT="$(pwd)"
pnpm --filter @cartoon/mcp-server start -- --http
# listens on 127.0.0.1:3333  POST /mcp  GET /health
```

Require HTTPS via a reverse proxy in production. Session IDs are **not** authentication.

## Tool catalog

See [MCP-TOOLS.md](./MCP-TOOLS.md). All tools use the `cartoon_` prefix.

## Rendering

`cartoon_create_render_job` / `cartoon_render_film` enqueue jobs and return immediately with a `jobId`. Poll `cartoon_get_render_job`. Jobs persist in `data/jobs.sqlite`. Completed jobs include ffprobe-validated output metadata.

## Security

See [MCP-SECURITY.md](./MCP-SECURITY.md).

## Further reading

- [MCP-PRODUCTION-AUDIT.md](./MCP-PRODUCTION-AUDIT.md)
- [MCP-TRANSPORTS.md](./MCP-TRANSPORTS.md)
- [MCP-DEPLOYMENT.md](./MCP-DEPLOYMENT.md)
- [MCP-TROUBLESHOOTING.md](./MCP-TROUBLESHOOTING.md)
