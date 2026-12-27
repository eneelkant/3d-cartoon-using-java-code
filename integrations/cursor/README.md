# Cursor integration

## Status: Supported (STDIO) — configuration validated against Cursor MCP docs format

## Skill

```bash
mkdir -p ~/.cursor/skills
ln -s "$(pwd)/skills/3d-cartoon-animator" ~/.cursor/skills/3d-cartoon-animator
```

## MCP (STDIO)

Copy `integrations/cursor/mcp.json` into your Cursor MCP settings and replace `/absolute/path/to/3d-cartoon-using-java-code`.

Required env:

- `CARTOON_WORKSPACE` — project/render sandbox root
- `CARTOON_REPO_ROOT` — monorepo root (for renderer CLI resolution)

## Example prompts

- “Create a funny elephant and monkey jungle bridge comedy project, generate storyboard, then queue a preview render.”
- “List tools and show cartoon://system/health.”

## Troubleshooting

See `docs/MCP-TROUBLESHOOTING.md`. Ensure `pnpm --filter @cartoon/mcp-server build` has been run.
