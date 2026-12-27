# P006 — Agent Ecosystem Plan

Date: 2026-12-28  
Base: `main` @ `09b7e92` (P005 Production Rendering Engine merged)  
Proposed implementation branch: `cursor/p006-agent-ecosystem-d687`

## Goal

Make the existing production MCP server the single control plane for AI clients (Cursor, Claude Desktop, ChatGPT/Codex, Gemini) so agents can create characters, films, dialogue, and renders end-to-end — without starting a second MCP server.

## Non-negotiables

- **One MCP server** (`packages/mcp-server`). Improve it; do not fork a second process/product surface.
- **Do not invent client capabilities.** Verify each host against its current docs for transport (STDIO vs Streamable HTTP), auth, and tool/resource/prompt support.
- **No credentials in examples.** Tokens/JWKS stay in env / secret managers; sample configs use placeholders only.
- Preserve P001–P005 tools, auth, sandbox, and rate limits.

## Current baseline (verified in-repo)

| Area | Status |
|---|---|
| STDIO transport | Implemented |
| Streamable HTTP | Implemented (`POST /mcp`, `GET /health`) |
| Auth | Bearer API token / JWT scopes |
| Tools | 114 `cartoon_*` including P005 render tools |
| Resources / prompts | Present; extend for agent workflows |
| Skill | `skills/3d-cartoon-animator/SKILL.md` |
| Client notes | `docs/AGENT-INTEGRATIONS.md`, `docs/MCP-TRANSPORTS.md`, `integrations/*` |

## Client matrix (do not claim parity)

| Client | Expected primary path | Verification required in P006 |
|---|---|---|
| **Cursor** | STDIO MCP + Agent Skill + rules | Confirm `integrations/cursor/mcp.json`; document tool discovery + long-job polling |
| **Claude Desktop / Claude Code** | STDIO (Desktop) / product MCP | Confirm Claude Desktop config shape vs Claude Code; document any HTTP remote limits |
| **ChatGPT / Codex** | Often remote HTTP MCP (product-dependent) | Verify whether Streamable HTTP + bearer is accepted; mark unsupported features explicitly |
| **Gemini** | Product-specific | Document actual supported protocol only after checking current Gemini MCP/tooling docs |

If a client cannot use MCP, ship a **manual workflow** (skill prompts + CLI) rather than fake MCP support.

## Workstreams

### 1. Production MCP server improvements

- Capability discovery resource already at `cartoon://system/capabilities` — enrich with render/worker/audio feature flags and client-safe limits.
- Harden long-running job UX: clear poll guidance for `cartoon_render_get` / `cartoon_get_render_job`.
- Structured errors for agent recovery (validation vs transient).
- Optional: progress notifications only where the MCP SDK + client actually support them (do not assume).

### 2. Cursor integration

- Keep STDIO as default; document HTTP bridge for Render Dashboard separately.
- Extend skill with P005 render + P004 audio workflows.
- Example agent flows: NL → film → dialogue → preview render → production profile submit.

### 3. Claude Desktop integration

- Provide a Desktop-ready MCP config (command/args/env placeholders).
- Document differences from Claude Code if any.
- Smoke checklist: list tools, create project, submit preview render, cancel.

### 4. ChatGPT / Codex integration

- Prefer documented remote MCP path if available; else experimental manual workflow.
- Never claim ChatGPT web has a universal skill loader (see existing AGENT-INTEGRATIONS).

### 5. Gemini integration

- Verify current Gemini MCP/tool support before writing install docs.
- Ship only what is confirmed; label the rest experimental.

### 6. Natural-language film creation

- Orchestrate existing tools: `cartoon_film_create` / storyboard → continuity → dialogue → `cartoon_render_submit`.
- Add/refine prompts for multi-step agent plans (no new server).
- Agent-controlled storyboard, character, dialogue, and rendering via existing MCP tools + thin workflow prompts.

### 7. Long-running job monitoring

- Document poll intervals and terminal statuses.
- Dashboard + MCP `cartoon_render_system_status` / worker status for operators.
- Idempotency keys for safe agent retries.

### 8. Auth, permissions, sandbox

- Scope matrix (`cartoon:tools`, future read-only scopes if needed).
- Workspace sandbox enforcement remains mandatory for imports/exports.
- Rate / concurrency limits remain env-driven.

### 9. Testing & docs

- Integration tests per client config fixture (where automatable).
- E2E agent workflow smoke (stdio client script).
- Update `AGENT-INTEGRATIONS`, `MCP-TRANSPORTS`, `MCP.md`, per-client `integrations/*/README.md`.
- Explicit “unsupported on client X” table — no false parity.

## Implementation sequence

1. Audit live client docs + refresh transport matrix.  
2. Enrich capabilities resource + agent-oriented prompts.  
3. Cursor skill + config polish + workflow examples.  
4. Claude Desktop config + smoke checklist.  
5. ChatGPT/Codex path (HTTP or documented fallback).  
6. Gemini verification + honest docs.  
7. Long-job monitoring helpers/tests.  
8. Regression across P001–P005 MCP tools.  
9. PR vs `main`, CI green, merge when approved.

## Out of scope for P006

- Second MCP server or broker.  
- Claiming distributed/cloud rendering (still local workers from P005).  
- Guaranteeing identical UX across all AI products.

## Success criteria

- Each supported client has accurate install docs for its **actual** transport.  
- Agents can drive character → film → dialogue → render using one server.  
- Long-running renders are monitorable without fake progress.  
- Credentials never appear in committed configs.  
- CI green; P001–P005 regressions pass.
