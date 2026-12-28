# Changelog

## 0.2.0 — 2026-12-28

### Added

- `@cartoon/platform` — auth modes, roles/ACL, local+S3 storage adapters, usage metering, health/ready helpers, file-backed project store
- API persistence under `$CARTOON_WORKSPACE/data`, auth routes, usage/storage endpoints, `/ready`
- MCP HTTP `/ready` probe (data dir + ffmpeg + auth config)
- Docker Compose full stack under `deploy/` (API, MCP, Studio)
- Docs: `P007-PRODUCTION-RELEASE.md`, `SECURITY.md`, `OPS.md`, `RELEASE.md`
- **P008 Animation Intelligence**: facial/IK/retarget/acting layers, `evaluateCharacterAnimation`, 6 `cartoon_animation_*` MCP tools (127 total), Studio Animation Intelligence workspace, timeline character-track evaluation

### Notes

- GitHub Pages remains Studio SPA only — not the full stack
- `oauth_stub` and S3-without-credentials are local/demo paths, not production IdP/cloud claims
- Animation clips remain backward compatible; intelligence layers are additive optional project state
- Jungle Adventure acceptance **PASS** (`docs/ACCEPTANCE-JUNGLE-ADVENTURE.md`); release audit recommends **0.2.0 RC**, not Latest, while Zod prod advisory remains (`docs/RELEASE-AUDIT.md`)
- UsageStore fix: serialized writes + `flush()`/`close()` (included via `#11`)

## 0.1.0 — 2026-12-27


### Added

- Independent 3D Cartoon Animator Pro monorepo
- Procedural character and scene engines (Three.js)
- Deterministic mock director + multi-scene storyboard
- Studio UI with viewport, timeline, scene/character editors
- Renderer CLI (Playwright + FFmpeg)
- MCP server tools
- Agent skill and integration docs (Cursor, Claude, ChatGPT/Codex, Gemini)
- Unit, integration, and Playwright e2e tests
- GitHub Actions CI and Pages workflow
