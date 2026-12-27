# Agent Client Configuration

Verify each product’s current docs before deploying. Features differ by client.

## Cursor (STDIO — supported)

See `integrations/cursor/mcp.json`. Env: `CARTOON_WORKSPACE`, `CARTOON_REPO_ROOT`.

## Claude Desktop / Code (STDIO — supported)

See `integrations/claude/mcp.json`. Confirm Desktop MCP shape against Anthropic docs.

## ChatGPT / Codex (experimental)

Do **not** assume ChatGPT web supports the same MCP STDIO path. Prefer skill/manual workflow or Streamable HTTP only if the product documents it. Example header placeholder: `Authorization: Bearer ${CARTOON_MCP_API_TOKEN}`.

## Gemini (experimental)

Verify Google’s current MCP/tooling support. Until verified live, use Studio UI + skill prompts. See `integrations/gemini/README.md`.
