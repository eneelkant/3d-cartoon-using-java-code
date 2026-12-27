# MCP Deployment

## Separation of concerns

| Surface | Role |
|---|---|
| GitHub Pages studio | Static frontend only — **not** a render host |
| Local STDIO MCP | Default for developers/agents; local renderer |
| Remote MCP HTTP | Optional; auth + HTTPS + persistent storage |
| Renderer workers | Allowlisted Node CLI + Playwright + FFmpeg |
| Project storage | `CARTOON_WORKSPACE/data/projects/*.json` + `jobs.sqlite` |

## Local

1. Build packages: `pnpm build`
2. Set `CARTOON_WORKSPACE` and `CARTOON_REPO_ROOT`
3. Run STDIO MCP via client config
4. Ensure Chromium (Playwright) + FFmpeg available for renders

## Remote Node host

1. Provision Node 22+
2. Set secrets: `CARTOON_MCP_API_TOKEN` or JWT JWKS trio
3. Persist `CARTOON_WORKSPACE` volume
4. Terminate TLS at reverse proxy; forward to `127.0.0.1:3333`
5. Set `CARTOON_MCP_ALLOWED_HOSTS` / `ALLOWED_ORIGINS`
6. Health check: `GET /health`
7. Cap concurrency via `CARTOON_MCP_MAX_CONCURRENT_RENDERS`

Remote rendering is optional; local STDIO continues to work without remote infra.

## npm package

`@cartoon/mcp-server` is prepared for eventual public publish (ESM, types, bin, README, MIT) but remains `private: true` until independently installable outside the monorepo workspace protocol.
