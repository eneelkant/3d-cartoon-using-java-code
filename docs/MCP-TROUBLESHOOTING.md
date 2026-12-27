# MCP Troubleshooting

## stdout pollution

Logs must use stderr. If a client fails to parse STDIO, ensure nothing prints to stdout except MCP JSON-RPC.

## Workspace errors

`Path escapes workspace` → set `CARTOON_WORKSPACE` to the intended root; avoid `..` segments in tool paths.

## Render jobs stuck / failed

1. Confirm `apps/renderer/dist/cli.js` exists (`pnpm --filter @cartoon/renderer build`)
2. Confirm Playwright Chromium installed
3. Confirm `ffmpeg` / `ffprobe` on PATH
4. Inspect job via `cartoon_get_render_job` or `cartoon://render-jobs/{id}`
5. Check stderr JSON logs for `render_job_failed`

## HTTP 401

Missing/invalid `Authorization: Bearer` token, or server auth unconfigured.

## HTTP 403 host

Host header not in allowlist — set `CARTOON_MCP_ALLOWED_HOSTS` or bind to localhost.

## Rate limit / 413

Lower request frequency or raise `CARTOON_MCP_RATE_LIMIT_PER_MIN` / `CARTOON_MCP_MAX_BODY_BYTES`.

## MCP Inspector

```bash
pnpm --filter @cartoon/mcp-server build
npx @modelcontextprotocol/inspector pnpm --filter @cartoon/mcp-server start
```

Set `CARTOON_WORKSPACE` in the Inspector env panel.
