# MCP server

```bash
pnpm --filter @cartoon/mcp-server build
CARTOON_WORKSPACE="$(pwd)" pnpm mcp
```

Tools validate inputs with Zod, return structured JSON, and restrict file writes to `CARTOON_WORKSPACE`.

Render tools return a **plan** plus CLI command; they do not execute arbitrary shells.
