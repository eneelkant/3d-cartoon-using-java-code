# MCP Transports

## STDIO

- Command: `pnpm --filter @cartoon/mcp-server start`
- Protocol traffic on stdout only; diagnostics on stderr (JSON lines)
- Graceful shutdown on SIGINT/SIGTERM

## Streamable HTTP

- Flag: `--http` or `CARTOON_MCP_TRANSPORT=http`
- Endpoint: `POST /mcp`
- Health: `GET /health` (no auth)
- Default mode: **stateless** (`sessionIdGenerator: undefined`)
- Optional sessionful mode: `CARTOON_MCP_HTTP_MODE=sessionful`
- Auth required on `/mcp`
- Deprecated HTTP+SSE is **not** the primary transport

## Client notes

| Client | STDIO | Streamable HTTP | Notes |
|---|---|---|---|
| Cursor | Supported | Partial / evolving | Prefer STDIO config in `integrations/cursor/mcp.json` |
| Claude Code | Supported | Where product supports remote MCP | See `integrations/claude/` |
| ChatGPT / Codex | Product-dependent | Often required for remote | See `integrations/chatgpt/README.md` |
| Gemini | Product-dependent | Product-dependent | See `integrations/gemini/README.md` |

Do not invent config keys; verify against each vendor’s current docs before deploying.
