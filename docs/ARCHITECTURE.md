# Architecture

3D Cartoon Animator Pro is a pnpm TypeScript monorepo.

## Apps

- `apps/studio` — React + Vite creative studio with interactive Three.js viewport
- `apps/renderer` — Playwright + FFmpeg offline renderer CLI
- `apps/api` — Hono API for projects and storyboard generation

## Packages

- `shared-types` — Zod schemas for projects, scenes, characters, storyboards, render configs
- `project-core` — versioned project CRUD and archives
- `storyboard-engine` — deterministic mock director + storyboard→project materialization
- `timeline-engine` — keyframes, easing, playhead helpers
- `animation-engine` — CartoonScene, camera, lighting
- `character-engine` — procedural cartoon characters and actions
- `scene-engine` — environments and style presets
- `audio-engine` — clip gain, subtitles, procedural SFX
- `rendering-engine` — presets, safe paths, ffmpeg arg builders
- `agent-orchestrator` — prompt→storyboard→QC pipeline
- `mcp-server` — MCP tool surface over the same APIs

## Data flow

```text
Prompt → Director → Storyboard JSON → Project Document
     → Studio Preview (WebGL)
     → Renderer (frames) → FFmpeg → MP4/WebM
```

AI providers are optional adapters. Core rendering is deterministic local code.
