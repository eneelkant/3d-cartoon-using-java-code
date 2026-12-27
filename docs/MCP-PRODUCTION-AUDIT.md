# MCP Production Audit (P001)

Date: 2026-12-27  
Branch: `feature/production-mcp-server`  
Scope: `packages/mcp-server` and related packages.

## Executive summary

The pre-P001 MCP package was a **partial, local-only demo**: STDIO transport, Zod-validated tool handlers, workspace path checks, and in-memory project storage. Render tools returned a **CLI plan** instead of executing jobs. There were no resources, prompts, HTTP transport, authentication, job persistence, protocol tests, or structured logging.

## SDK evaluation

| Option | Version | Spec | Notes |
|---|---|---|---|
| `@modelcontextprotocol/sdk` (v1) | **1.32.3** (chosen) | ≤ 2025-11-25 | Maintained; Streamable HTTP + `McpServer`; Zod 3.25+ compatible |
| `@modelcontextprotocol/server` (v2) | 2.6.0 | 2026-07-28 | Requires **Zod ^4.2.0** via `@modelcontextprotocol/core` |

**Decision:** Stay on **`@modelcontextprotocol/sdk@1.32.3`** and migrate internals to `McpServer` + `StdioServerTransport` + `StreamableHTTPServerTransport`.

**Reason for not migrating to v2 now:** The monorepo’s `@cartoon/*` packages standardize on Zod 3 schemas. A v2 cutover forces a workspace-wide Zod 4 migration and dual-schema churn. Documented as follow-up; not a permanent rejection of v2.

## Component classification

| Component | Status | Notes |
|---|---|---|
| STDIO transport | Working → Requires improvement | Worked; stdout pollution risk if logging misused |
| Streamable HTTP | Missing | Added in P001 |
| HTTP+SSE | Missing (intentionally) | Deprecated; not primary |
| Tool registration | Partially implemented | 13 tools; weak JSON Schema exposure (`additionalProperties: true`) |
| Tool input schemas | Working | Zod present; upgrade to `registerTool` + JSON Schema |
| Tool output schemas | Missing | Structured JSON text only |
| Project CRUD tools | Partially implemented | Create/export only; list/get/update/delete/import missing |
| Storyboard tools | Partially implemented | Generate only |
| Scene tools | Partially implemented | Create only |
| Character tools | Partially implemented | Add/update only |
| Animation tools | Partially implemented | fps/fov/ambient only |
| Render execution | Insecure / Incomplete | Returned shell-like plan string; no job runner |
| Job persistence | Missing | In-memory store only |
| Resources | Missing | |
| Prompts | Missing | |
| Auth (remote) | Missing | |
| Rate limits / body limits | Missing | |
| Workspace path allowlist | Working | Via `assertSafePath` |
| Symlink hardening | Missing | Soften risk documented |
| Observability | Missing | stderr only |
| Tests | Missing | No MCP protocol/stdio/HTTP tests |
| Docs | Partially implemented | Minimal `docs/MCP.md` |
| Integrations configs | Partially implemented | Cursor README only; no mcp.json |

## Security findings (pre-P001)

1. **Insecure / Incomplete:** `render_*` returned a user-facing CLI command string that looked like an invitation to shell execution (not executed by the server, but misleading).  
2. **Missing:** Remote auth, origin/host checks, rate limits.  
3. **Working:** Workspace path restriction for export/inspect.  
4. **Requires improvement:** Tool schemas advertised empty properties to clients.

## Dependency snapshot (pre-P001)

- `@modelcontextprotocol/sdk`: ^1.8.0 (resolved older)  
- `zod`: ^3.24.2  
- No Express/Hono HTTP surface in mcp-server  
- No SQLite / job DB  

## Target after P001

- Production tool catalog with `cartoon_*` names  
- Disk-backed projects + `node:sqlite` job store  
- Real render worker invoking allowlisted renderer CLI  
- STDIO + Streamable HTTP  
- Bearer / optional JWT auth for HTTP  
- Resources + prompts  
- Protocol, security, and smoke render tests  

## Post-P001 status (this branch)

| Component | Status |
|---|---|
| SDK | COMPLETE — retained `@modelcontextprotocol/sdk@1.32.3`; v2 deferred (Zod 4) |
| STDIO | COMPLETE |
| Streamable HTTP | COMPLETE (stateless default; sessionful optional) |
| Auth | COMPLETE for bearer + optional JWT |
| Tools | COMPLETE — 45 `cartoon_*` tools |
| Resources | COMPLETE |
| Prompts | COMPLETE — 9 prompts |
| Render jobs | COMPLETE — SQLite persistence, worker, ffprobe validation |
| Tests | COMPLETE — unit + protocol + stdio + http + render job |
| Docs / integrations | COMPLETE |
| npm publish | NOT IMPLEMENTED — package remains private workspace |
| Remote production deploy | NOT IMPLEMENTED — docs only |
