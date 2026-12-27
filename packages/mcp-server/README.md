# @cartoon/mcp-server

Production MCP server for **3D Cartoon Animator Pro**.

## Transports

- **STDIO** (default): local agents (Cursor, Claude Code)
- **Streamable HTTP** (`--http`): remote agents with bearer/JWT auth

```bash
pnpm --filter @cartoon/mcp-server build
CARTOON_WORKSPACE=/path/to/workspace pnpm --filter @cartoon/mcp-server start
CARTOON_MCP_API_TOKEN=... pnpm --filter @cartoon/mcp-server start -- --http
```

CLI binary after build: `cartoon-animator-mcp`.

## Capabilities

- 45 `cartoon_*` tools (projects, storyboard, scenes, characters, animation, render jobs, audio, export)
- Resources under `cartoon://...`
- Reusable prompts for film/scene workflows
- SQLite-backed render job store + allowlisted renderer worker
- Workspace path sandboxing

## SDK

Uses `@modelcontextprotocol/sdk@1.32.3` (Zod 3 compatible). See `docs/MCP-PRODUCTION-AUDIT.md`.

## License

MIT
