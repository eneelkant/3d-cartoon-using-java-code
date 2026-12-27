# Render Architecture (P005)

Production rendering extends the existing Playwright + Three.js + FFmpeg pipeline. It does **not** introduce a second renderer.

## Layers

| Layer                 | Responsibility                              | Location                                                                         |
| --------------------- | ------------------------------------------- | -------------------------------------------------------------------------------- |
| Profiles              | Validated resolution/FPS/codec presets      | `packages/rendering-engine/src/profiles.ts`, `shared-types/render-production.ts` |
| Job store             | Persistent SQLite jobs + leases             | `packages/mcp-server/src/store/job-store.ts`                                     |
| Artifact store        | Output metadata (video, logs, mixes)        | `packages/mcp-server/src/store/artifact-store.ts`                                |
| Queue / orchestration | Priority queue, concurrency, pause/resume   | `packages/mcp-server/src/jobs/render-service.ts`                                 |
| Local workers         | Registration, heartbeat, lease ownership    | `packages/mcp-server/src/jobs/workers.ts`                                        |
| Frame capture         | Deterministic timeline seek + PNG           | `apps/renderer` (Playwright)                                                     |
| Encode / mux          | FFmpeg video + P004 audio mix               | `apps/renderer` + `audio-engine`                                                 |
| Recovery              | Abandoned-job reclaim, retry classes        | `packages/rendering-engine/src/recovery.ts`                                      |
| Dashboard             | Live queue UI via authenticated HTTP bridge | `apps/studio/src/pages/RenderDashboard.tsx`                                      |
| MCP                   | Tools / resources / prompts                 | `packages/mcp-server`                                                            |

## Implemented vs future

| Capability                     | Status                                                            |
| ------------------------------ | ----------------------------------------------------------------- |
| Local in-process workers       | **Implemented**                                                   |
| Configurable local concurrency | **Implemented** (`CARTOON_MCP_MAX_CONCURRENT_RENDERS`, default 1) |
| Remote / cloud workers         | **Documented interface only** — not implemented                   |
| Message brokers                | **Not used**                                                      |

## Data flow

```text
MCP / Dashboard → RenderService.createJob → SQLite queue
  → local worker claims job (lease + heartbeat)
  → validate profile against host limits
  → spawn renderer CLI (frames → encode → mux → ffprobe)
  → ArtifactStore + job completed
```

Progress updates come from real frame-capture log lines, never from timers.
