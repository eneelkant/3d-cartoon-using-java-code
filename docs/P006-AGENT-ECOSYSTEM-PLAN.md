# P006 — AI Agent Ecosystem Plan

Date: 2026-12-28  
Base: `main` @ `09b7e92`  
Branch: `cursor/p006-agent-ecosystem-d687`

## Goals

Make the existing MCP server a practical agent control plane for film creation without a second server.

## Deliverables

1. Versioned capability registry (`cartoon://system/capabilities` + `cartoon_agent_capabilities`).
2. Workflow catalog + persistent workflow runs (SQLite) composing existing tools.
3. Agent Integrations studio workspace.
4. Client configuration docs (Cursor / Claude / ChatGPT / Gemini) with honest transport support.
5. Security: no secrets in examples; sandbox + auth unchanged; audit of agent workflow events.
6. Tests: unit + integration + e2e agent workflow → render job.

## Non-goals

- Second MCP server.
- Claiming identical MCP features across all AI clients.
- Fake “live integrations” that are docs-only (label alternatives clearly).

## Implementation order

1. Types + capability manifest
2. Workflow definitions + store + executor
3. MCP tools/resources/prompts
4. Agent Integrations UI
5. Client docs + skill update
6. Tests, CI, PR merge
