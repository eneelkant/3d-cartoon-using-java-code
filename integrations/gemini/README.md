# Google Gemini MCP integration

## Status: PARTIALLY COMPLETE — product MCP support varies; validate against current Google AI / Gemini CLI docs

## Transports

1. **STDIO** — when the Gemini CLI / IDE agent supports spawning local MCP servers, use the same launch command as Cursor (`pnpm --filter @cartoon/mcp-server start` with workspace env).
2. **Streamable HTTP** — when remote MCP is supported, use `POST https://host/mcp` with bearer auth from this server.

## Authentication

Set `CARTOON_MCP_API_TOKEN` (or JWT JWKS trio) for HTTP. Gemini-side OAuth/connector setup must follow Google’s docs — this server does not implement a custom Gemini OAuth UI.

## Tool examples

Same `cartoon_*` catalog as other clients. Start with `cartoon_list_projects` and `cartoon://system/capabilities`.

## Limitations

- Do not invent Gemini-specific JSON config keys here; Google’s documented format may differ from Cursor’s `mcpServers` map.
- End-to-end Gemini UI testing is **not** claimed in this repository’s CI. In-repo coverage is protocol/HTTP/STDIO against the official TypeScript MCP SDK client.
