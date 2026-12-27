# MCP Inspector / client validation

Date: 2026-12-27 (Asia/Calcutta)

## Commands

```bash
pnpm --filter @cartoon/mcp-server build
CARTOON_WORKSPACE="$(pwd)" CARTOON_REPO_ROOT="$(pwd)" \
  npx @modelcontextprotocol/inspector \
  node packages/mcp-server/dist/cli.js
```

Automated equivalents used in CI (official SDK client):

```bash
pnpm test:integration
# covers: in-memory protocol, STDIO spawn, Streamable HTTP + auth, real render job
```

## Results (sanitized)

| Check | Result |
|---|---|
| Initialize / capabilities | PASS (`tools`, `resources`, `prompts`, `logging`) |
| tools/list | PASS — 45 `cartoon_*` tools |
| tools/call `cartoon_create_project` | PASS |
| resources/list + read `cartoon://system/capabilities` | PASS |
| prompts/list | PASS — 9 prompts |
| STDIO JSON-RPC | PASS — `tests/integration/mcp-stdio.test.ts` |
| HTTP auth missing token | PASS — 401 |
| HTTP bearer + tools/list | PASS |
| Render job → ffprobe metadata | PASS — `tests/integration/mcp-render-job.test.ts` |

Interactive Inspector UI was not required for CI; SDK client coverage exercises the same protocol surface.
