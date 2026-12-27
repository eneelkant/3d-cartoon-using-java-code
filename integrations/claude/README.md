# Claude Code integration

## Status: STDIO supported via mcp.json; remote HTTP where Claude product supports MCP HTTP

## Local STDIO

Use `integrations/claude/mcp.json` (same shape as Claude Code MCP server entries — `command` / `args` / `env`). Replace absolute paths.

```bash
pnpm --filter @cartoon/mcp-server build
```

## Remote Streamable HTTP (when supported by the client)

1. Run `pnpm --filter @cartoon/mcp-server start -- --http` with `CARTOON_MCP_API_TOKEN` set behind HTTPS.
2. Point the client at `https://your-host/mcp` with `Authorization: Bearer <token>`.
3. Prefer stateless mode unless the client documents session headers.

## Tool examples

- `cartoon_generate_storyboard` with a kids-animal prompt
- `cartoon_render_film` then poll `cartoon_get_render_job`

## Limitations

Remote MCP availability varies by Claude product surface. Prefer STDIO for local Claude Code unless remote MCP is documented for your build.
