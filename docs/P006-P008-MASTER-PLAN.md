# P006–P008 Master Plan

Date: 2026-12-28  
Base: `main` @ `09b7e92` (P005 Production Rendering Engine — CI green)

## Dependency gate (verified)

| Check                      | Result                                                |
| -------------------------- | ----------------------------------------------------- |
| P005 merge in main history | `09b7e92d82fe30080425d7746d62f0e8669d2599`            |
| Post-merge CI              | `build-test` + `secret-scan` + pages `deploy` success |
| Clean build                | OK                                                    |
| Smoke render + ffprobe     | H.264 + AAC                                           |

## Sequential delivery

| Step | Milestone                            | Branch                                    | PR title                              |
| ---- | ------------------------------------ | ----------------------------------------- | ------------------------------------- |
| 1    | P006 AI Agent Ecosystem              | `cursor/p006-agent-ecosystem-d687`        | P006: AI Agent Ecosystem              |
| 2    | P007 Public Production Release       | `cursor/p007-production-release-d687`     | P007: Public Production Release       |
| 3    | P008 Advanced Animation Intelligence | `cursor/p008-animation-intelligence-d687` | P008: Advanced Animation Intelligence |

Each milestone: implement → test → PR vs `main` → CI green → squash-merge (exact head SHA) → verify main → only then start the next.

## Architecture continuity

- One MCP server (`packages/mcp-server`).
- Reuse P001–P005 tools; add orchestration / meta tools only.
- Local-first; no required cloud or paid AI APIs.
- Honest per-client MCP transport matrix (no false parity).

## Milestone summaries

### P006 — Agent Ecosystem

Capability manifest, workflow templates + persistent workflow runs, Agent Integrations UI, client configs/docs, long-job render polling via P005.

### P007 — Production Release

Auth/roles, project isolation, storage adapters, usage metering foundations, Docker Compose full-stack, security/ops docs, release process — without claiming Pages alone is full-stack.

Implementation: `@cartoon/platform`, API persistence + auth routes, `deploy/docker-compose.yml`, MCP `/ready`, docs in `P007-PRODUCTION-RELEASE.md` / `SECURITY.md` / `OPS.md` / `RELEASE.md`. Version train `0.2.0`.

### P008 — Animation Intelligence

Facial/IK/retarget/procedural acting layers on character-engine + timeline; MCP animation tools; Animation Intelligence UI; backward-compatible clips.

Implementation: `shared-types` animation intelligence schemas, `character-engine` evaluate/IK/retarget/acting, timeline character-track eval, 6 `cartoon_animation_*` MCP tools (TOOL_COUNT 127), Studio Animation Intelligence page, docs `ANIMATION-INTELLIGENCE.md`.

## Final gates

After P008: Jungle Adventure E2E acceptance report, release candidate, changelog/semver, only then stable GitHub release if security gates pass.

**Status (2026-12-28):** P008 merged `#11` @ `e7a79cf`. Acceptance + release audit published in `docs/ACCEPTANCE-JUNGLE-ADVENTURE.md` and `docs/RELEASE-AUDIT.md`. RC recommended; Latest stable deferred on Zod audit advisory.
