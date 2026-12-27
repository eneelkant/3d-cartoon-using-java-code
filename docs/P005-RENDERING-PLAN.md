# P005 — Production Rendering Engine Plan

Date: 2026-12-27  
Base: `main` @ `23f718a` (P004 Audio/Lip-Sync merged)  
Branch: `cursor/p005-production-rendering-d687`

## Assessment

| Area        | Current                                 | P005 approach                                                             |
| ----------- | --------------------------------------- | ------------------------------------------------------------------------- |
| Jobs        | SQLite `render_jobs`, 11 statuses       | Extend schema: priority, frames, worker lease, retries, muxing, artifacts |
| Queue       | Serial pump, concurrency=1              | Configurable concurrency, pause/resume, prioritize, filter                |
| Worker      | Inline Node spawn of renderer CLI       | Local worker registry + lease/heartbeat + recovery                        |
| Profiles    | preview/standard/fullHd/ultraHd         | Production profiles + validation + HW gate for 4K                         |
| Pipeline    | Playwright frames → FFmpeg + P004 audio | Keep; report frame progress; mux/verify stages                            |
| UI          | Alert-only “run CLI”                    | Render Dashboard with live job progress                                   |
| MCP         | create/get/list/cancel/render_*         | Add submit/retry/prioritize/profiles/artifacts/worker/system tools        |
| Distributed | None                                    | Interface + docs only — **local workers implemented**                     |

## Non-goals this milestone

- Real remote/cloud workers (document only).
- Claiming 4K works on underpowered hosts.
- Simulated progress timers.

## Implementation order

1. Types + SQLite migration
2. Queue/worker/recovery
3. Profiles + artifacts
4. Dashboard
5. MCP + tests + docs + PR merge
