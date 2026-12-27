# 3D Cartoon Animator Pro

**From a simple prompt to a complete animated cartoon film.**

Professional AI-assisted **3D cartoon animation** studio. You describe a story in natural language; the platform builds a structured storyboard, procedural Three.js characters and environments, multi-scene timelines, and a locally rendered video — without paid AI video-generation services.

Repository: [eneelkant/3d-cartoon-using-java-code](https://github.com/eneelkant/3d-cartoon-using-java-code)

## Features

- Natural-language → storyboard → multi-scene project
- **Film Director** workspace: templates, scene/shot editing, cinematic cameras, continuity checks, timeline playback with renderable transitions
- Procedural cartoon characters + **Character Studio** (library identity, proportions, expressions, animation preview, GLB import/export)
- **Dialogue Studio**: character dialogue, voice profiles, approximate lip-sync, SFX/music mix, SRT/VTT
- Character presets including elephant, monkey, bear, giraffe, gorilla, and human variants
- Environments (jungle, beach, village, indoor, …), style presets, camera keyframes, lighting, fog, soft shadows
- Interactive studio: viewport, timeline, scene/character/film editors, undo/redo, save/export
- Local deterministic rendering via Playwright + FFmpeg (MP4 / WebM / PNG) with mixed audio + visemes
- **Production render engine**: persistent jobs, priority queue, local workers, profiles (720p–4K gated), artifacts, Render Dashboard
- Offline espeak-ng TTS, procedural audio bed, dialogue ducking, subtitle cues
- Agent Skill + Cursor / Claude / Codex / Gemini docs
- Production MCP server (`cartoon_*` project, character, film, audio, render, and **agent workflow** tools)
- **Agent Integrations** workspace + capability discovery (`cartoon_agent_capabilities`)
- Production foundations: optional API auth/ACL, persisted projects, storage adapters, usage metering, Docker Compose (`deploy/`)
- **Animation Intelligence**: additive facial / IK / retarget / acting layers + MCP tools + Studio workspace
- Vitest + Playwright CI

## Architecture

```text
apps/studio          React + Vite creative studio
apps/renderer        Headless frame capture + FFmpeg encode
apps/api             Hono project/storyboard API
packages/*           Engines, schemas, MCP, orchestration
skills/3d-cartoon-animator   Portable Agent Skill
```

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Prerequisites

- Node.js 22+
- pnpm 10+
- FFmpeg
- Chromium/Chrome (Playwright)

## Install

```bash
pnpm install
pnpm build
```

## Quick start

```bash
pnpm dev
```

Open the studio → **Open Elephant & Monkey demo** → **Play**.

First animation tutorial: the demo prompt creates four jungle scenes (approach, bridge crossing, collapse, monkey laugh).

### Screenshots

![Studio dashboard](docs/media/dashboard.png)

![Elephant and Monkey studio viewport](docs/media/studio-viewport.png)

## Render the demo film

```bash
pnpm --filter @cartoon/renderer build
pnpm render:example
```

Output lands in `render-output/elephant-monkey/film.mp4`.

### Production render queue (MCP)

```bash
# Submit via MCP tools: cartoon_render_submit / cartoon_render_get
# Or open Studio → Render Dashboard (configure MCP HTTP base + bearer token)
```

Docs: [RENDER-ARCHITECTURE.md](docs/RENDER-ARCHITECTURE.md) · [RENDER-MCP.md](docs/RENDER-MCP.md)

## Example prompt

> Create a funny 3D cartoon animation of an elephant and a monkey in a jungle. The elephant crosses a wooden bridge, the bridge breaks, the elephant falls into the river and the monkey laughs. Add cinematic camera movements, funny facial expressions, colorful lighting and sound effects.

## Agent integrations

| Integration     | Status                                               |
| --------------- | ---------------------------------------------------- |
| Cursor          | Supported                                            |
| Claude Code     | Supported                                            |
| ChatGPT / Codex | Partially supported / Experimental (see notes)       |
| Gemini          | Experimental                                         |
| MCP server      | Production STDIO + Streamable HTTP (see docs/MCP.md) |

Skill: [`skills/3d-cartoon-animator/SKILL.md`](skills/3d-cartoon-animator/SKILL.md)  
Guides: [`docs/AGENT-INTEGRATIONS.md`](docs/AGENT-INTEGRATIONS.md) · [`integrations/`](integrations/) · [`docs/MCP.md`](docs/MCP.md)

### MCP quick start

```bash
pnpm --filter @cartoon/mcp-server build
CARTOON_WORKSPACE="$(pwd)" CARTOON_REPO_ROOT="$(pwd)" pnpm mcp
```

Cursor/Claude configs: `integrations/cursor/mcp.json`, `integrations/claude/mcp.json`.  
Remote HTTP: `pnpm --filter @cartoon/mcp-server start -- --http` with `CARTOON_MCP_API_TOKEN` set.

## Testing

```bash
pnpm typecheck
pnpm lint
pnpm test:unit
pnpm test:integration
pnpm test:e2e
pnpm build
```

## Production stack (Docker)

GitHub Pages hosts the Studio SPA only. For API + MCP + Studio together:

```bash
cp deploy/.env.example deploy/.env
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up --build
```

See [docs/P007-PRODUCTION-RELEASE.md](docs/P007-PRODUCTION-RELEASE.md) and [docs/OPS.md](docs/OPS.md).

## Security

See [docs/SECURITY.md](docs/SECURITY.md).

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Neelkant Ekbote.

Third-party notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

## Documentation

- [Installation](docs/INSTALLATION.md)
- [Quick start](docs/QUICKSTART.md)
- [Development](docs/DEVELOPMENT.md)
- [Rendering](docs/RENDERING.md)
- [Storyboard](docs/STORYBOARD.md)
- [Characters](docs/CHARACTER-SYSTEM.md)
- [Audio](docs/AUDIO.md)
- [MCP](docs/MCP.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Roadmap](docs/ROADMAP.md)
- [P007 Production Release](docs/P007-PRODUCTION-RELEASE.md)
- [Animation Intelligence](docs/ANIMATION-INTELLIGENCE.md)
- [Jungle Adventure acceptance](docs/ACCEPTANCE-JUNGLE-ADVENTURE.md)
- [Release audit](docs/RELEASE-AUDIT.md)
- [Ops](docs/OPS.md)
- [Release process](docs/RELEASE.md)
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)

## Known limitations

- Facial performance is procedural (eyes/mouth), not full facial mocap or lip sync
- MCP render tools return a local CLI plan; encoding runs on the renderer host
- ChatGPT web and Gemini skill loading vary by product — see integration READMEs
- Ultra HD depends on machine GPU/CPU capacity
