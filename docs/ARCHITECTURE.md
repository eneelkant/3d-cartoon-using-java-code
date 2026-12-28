# Architecture

3D Cartoon Animator Pro is a pnpm TypeScript monorepo.

## Apps

- `apps/studio` — React + Vite creative studio with Character Studio, Film Director, Dialogue Studio, and **Render Dashboard**
- `apps/renderer` — Playwright + FFmpeg offline renderer CLI (transitions, audio mix, visemes)
- `apps/api` — Hono API for projects and storyboard generation

## Packages

- `shared-types` — Zod schemas for projects, films/shots, characters, dialogue/audio, storyboards, render configs + production profiles
- `project-core` — versioned project CRUD and archives
- `storyboard-engine` — deterministic film director, templates, continuity, storyboard→project
- `timeline-engine` — keyframes, easing, playhead, film timeline + transition windows
- `animation-engine` — CartoonScene, camera controller, **camera director**
- `character-engine` — species-specific builders, geometry helpers, studio materials/lights, proportions, facial expressions, visemes, clip registry, library store, GLB I/O, NL parser (P009)
- `scene-engine` — environments and style presets
- `audio-engine` — TTS (espeak), visemes, mixer/ducking, procedural SFX, subtitles
- `rendering-engine` — presets, production profiles, recovery helpers, ffmpeg arg builders
- `agent-orchestrator` — prompt→storyboard→QC pipeline
- `mcp-server` — MCP tools for projects, characters, films, audio, and **production render jobs** (queue, workers, artifacts)

## Character identity

Library characters are versioned `CharacterDefinition` records (stable IDs). Scene `CharacterInstance` rows may reference `libraryCharacterId` and optionally set `appearanceOverride`. See `docs/CHARACTER-DATA-MODEL.md`.

## Film layer

Optional `project.film` settings plus per-scene `shots[]` and transition effects. See `docs/FILM-DATA-MODEL.md`.

## Data flow

```text
Prompt → Film Director → Storyboard + Shots → Project Document
     → Studio / Film Director / Character Studio / Dialogue Studio / Render Dashboard
     → Render queue (SQLite) → local worker → Renderer (frames + visemes + audio mix) → FFmpeg → MP4/WebM
```

AI providers are optional adapters. Core rendering, character generation, film direction, and offline TTS (espeak-ng) are local code.

## Audio layer

See `docs/AUDIO-ARCHITECTURE.md`. Dialogue links to character + scene/shot IDs; lip-sync drives `CharacterRig.setViseme` in preview and final frames.

## Production rendering (P005)

Persistent jobs, priority queue, local workers with leases, profiles (preview/standard/high/ultra), artifact store, MCP tools, and Render Dashboard. Remote/distributed workers are an extension point only — see `docs/RENDER-ARCHITECTURE.md`.
