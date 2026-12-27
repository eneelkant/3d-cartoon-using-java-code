# Architecture

3D Cartoon Animator Pro is a pnpm TypeScript monorepo.

## Apps

- `apps/studio` — React + Vite creative studio with interactive Three.js viewport and **Character Studio**
- `apps/renderer` — Playwright + FFmpeg offline renderer CLI
- `apps/api` — Hono API for projects and storyboard generation

## Packages

- `shared-types` — Zod schemas for projects, scenes, characters (`CharacterDefinition` library identity), storyboards, render configs
- `project-core` — versioned project CRUD and archives
- `storyboard-engine` — deterministic mock director + storyboard→project materialization
- `timeline-engine` — keyframes, easing, playhead helpers
- `animation-engine` — CartoonScene, camera, lighting
- `character-engine` — procedural presets, proportions, facial expressions, clip registry, library store, GLB I/O, NL parser
- `scene-engine` — environments and style presets
- `audio-engine` — clip gain, subtitles, procedural SFX
- `rendering-engine` — presets, safe paths, ffmpeg arg builders
- `agent-orchestrator` — prompt→storyboard→QC pipeline
- `mcp-server` — MCP tool surface (projects, render jobs, character library) over the same APIs

## Character identity

Library characters are versioned `CharacterDefinition` records (stable IDs). Scene `CharacterInstance` rows may reference `libraryCharacterId` and optionally set `appearanceOverride`. See `docs/CHARACTER-DATA-MODEL.md`.

## Data flow

```text
Prompt → Director → Storyboard JSON → Project Document
     → Studio Preview / Character Studio (WebGL)
     → Renderer (frames) → FFmpeg → MP4/WebM
```

AI providers are optional adapters. Core rendering and character generation are deterministic local code.
