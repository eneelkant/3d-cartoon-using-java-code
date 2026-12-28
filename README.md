<div align="center">

# 3D Cartoon Animator Pro

**Your imagination. Your characters. Your animated films.**

Create expressive 3D characters, direct cinematic scenes, and produce complete animated films with an AI-assisted procedural studio.

<br/>

### [OPEN LIVE WEBSITE](https://eneelkant.github.io/3d-cartoon-using-java-code/)

### [Open the Studio Demo](https://eneelkant.github.io/3d-cartoon-using-java-code/)

<br/>

<img src="apps/studio/public/showcase/hero/hero-poster.webp" alt="3D Cartoon Animator Pro hero — procedural elephant showcase render" width="720" />

<br/>

`Character Studio` · `Film Director` · `Audio + Lip-Sync` · `Animation Intelligence` · `Production Rendering` · `MCP Agents`

</div>

---

## Live product showcase

The GitHub Pages homepage is a premium public showcase with character galleries, an interactive Three.js viewer, animation / expression previews, and the jungle demo film — then **Launch Studio** for the full creative app.

| | |
| --- | --- |
| Live website | https://eneelkant.github.io/3d-cartoon-using-java-code/ |
| Repository | https://github.com/eneelkant/3d-cartoon-using-java-code |

## Character gallery

Original stills rendered from `@cartoon/character-engine` species-specific builders (P009):

<p>
  <img src="apps/studio/public/showcase/characters/character-sheet.webp" alt="Eleven-character sheet in neutral studio lighting" width="720" />
</p>

| | | | |
| --- | --- | --- | --- |
| <img src="apps/studio/public/showcase/characters/cat.webp" alt="Cat preset" width="140" /> Cat | <img src="apps/studio/public/showcase/characters/dog.webp" alt="Dog preset" width="140" /> Dog | <img src="apps/studio/public/showcase/characters/elephant.webp" alt="Ellie the Elephant" width="140" /> Elephant | <img src="apps/studio/public/showcase/characters/monkey.webp" alt="Miko the Monkey" width="140" /> Monkey |
| <img src="apps/studio/public/showcase/characters/bear.webp" alt="Bruno the Bear" width="140" /> Bear | <img src="apps/studio/public/showcase/characters/giraffe.webp" alt="Gigi the Giraffe" width="140" /> Giraffe | <img src="apps/studio/public/showcase/characters/gorilla.webp" alt="Goro the Gorilla" width="140" /> Gorilla | <img src="apps/studio/public/showcase/characters/lion.webp" alt="Leo the Lion" width="140" /> Lion |
| <img src="apps/studio/public/showcase/characters/rabbit.webp" alt="Ruby Rabbit" width="140" /> Rabbit | <img src="apps/studio/public/showcase/characters/human.webp" alt="Human preset" width="140" /> Human | <img src="apps/studio/public/showcase/characters/fantasy.webp" alt="Spark the Fantasy" width="140" /> Fantasy | |

<p>
  <img src="apps/studio/public/showcase/characters/character-expressions.webp" alt="Expression collage from procedural characters" width="420" />
  <img src="apps/studio/public/showcase/characters/character-actions.webp" alt="Action pose collage from procedural characters" width="420" />
</p>

## Animation gallery

| Clip | Preview |
| --- | --- |
| Elephant motion | <img src="apps/studio/public/showcase/animations/elephant-wave.webp" alt="Elephant animation preview" width="180" /> |
| Monkey dance | <img src="apps/studio/public/showcase/animations/monkey-dance.webp" alt="Monkey dance preview" width="180" /> |
| Bear walk | <img src="apps/studio/public/showcase/animations/bear-walk.webp" alt="Bear walk preview" width="180" /> |
| Giraffe idle | <img src="apps/studio/public/showcase/animations/giraffe-idle.webp" alt="Giraffe idle preview" width="180" /> |

Play live clips in the interactive viewer on the website (OrbitControls + procedural rig).

## Facial expressions

Supported expression IDs: neutral, happy, sad, angry, surprised, scared, curious, sleepy, laughing, crying.

<p>
  <img src="apps/studio/public/showcase/expressions/elephant-happy.webp" alt="Elephant happy" width="140" />
  <img src="apps/studio/public/showcase/expressions/elephant-surprised.webp" alt="Elephant surprised" width="140" />
  <img src="apps/studio/public/showcase/expressions/elephant-laugh.webp" alt="Elephant laughing" width="140" />
  <img src="apps/studio/public/showcase/expressions/monkey-laugh.webp" alt="Monkey laughing" width="140" />
  <img src="apps/studio/public/showcase/expressions/monkey-sad.webp" alt="Monkey sad" width="140" />
</p>

Dialogue Studio layers viseme lip-sync on top of these expressions.

## Sample film

**Elephant and Monkey Jungle Adventure** — approach, bridge crossing, collapse, monkey laugh.

<p>
  <img src="apps/studio/public/showcase/films/jungle-adventure-poster.webp" alt="Jungle adventure film poster" width="480" />
</p>

Preview on the live site (MP4 with native controls, no autoplay audio). Local render:

```bash
pnpm render:example
```

## Studio screenshots

![Studio dashboard](docs/media/dashboard.png)

![Elephant and Monkey studio viewport](docs/media/studio-viewport.png)

## Capabilities

- Natural-language → storyboard → multi-scene project
- **Character Studio** — presets, proportions, expressions, GLB import/export
- **Film Director** — templates, cameras, continuity, timeline
- **Dialogue Studio** — dialogue, approximate lip-sync, SFX/music, SRT/VTT
- **Production rendering** — Playwright + FFmpeg, queue, profiles, artifacts
- **Animation Intelligence** — facial / IK / retarget / acting layers
- **MCP + agent docs** — Cursor & Claude verified; Codex/Gemini experimental

## Architecture

```text
Prompt → Storyboard → Character Studio → Film Director → Animation & Audio → Render Queue → Final Film
```

```text
apps/studio          React + Vite creative studio + public showcase
apps/renderer        Headless frame capture + FFmpeg encode
apps/api             Hono project/storyboard API
packages/*           Engines, schemas, MCP, orchestration
skills/3d-cartoon-animator   Portable Agent Skill
```

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) · Showcase: [docs/PREMIUM-SHOWCASE-REDESIGN.md](docs/PREMIUM-SHOWCASE-REDESIGN.md)

## Example animation prompt

> Create a funny 3D cartoon animation of an elephant and a monkey in a jungle. The elephant crosses a wooden bridge, the bridge breaks, the elephant falls into the river and the monkey laughs. Add cinematic camera movements, funny facial expressions, colorful lighting and sound effects.

## Quick start

```bash
pnpm install
pnpm build
pnpm dev
```

Open the showcase → **Launch Studio** → **Open Elephant & Monkey demo** → **Play**.

## Installation

Prerequisites: Node.js 22+, pnpm 10+, FFmpeg, Chromium/Chrome (Playwright).

```bash
pnpm install
pnpm build
```

Guides: [docs/INSTALLATION.md](docs/INSTALLATION.md) · [docs/QUICKSTART.md](docs/QUICKSTART.md)

## Rendering example

```bash
pnpm --filter @cartoon/renderer build
pnpm render:example
```

Output: `render-output/elephant-monkey/film.mp4`.

## AI agent integration

| Integration | Status |
| --- | --- |
| Cursor | Supported |
| Claude Code / Desktop | Supported |
| ChatGPT / Codex | Experimental |
| Gemini | Experimental |
| MCP server | Supported (STDIO + optional HTTP) |

Skill: [`skills/3d-cartoon-animator/SKILL.md`](skills/3d-cartoon-animator/SKILL.md)  
Guides: [`docs/AGENT-INTEGRATIONS.md`](docs/AGENT-INTEGRATIONS.md)

### MCP setup

```bash
pnpm --filter @cartoon/mcp-server build
CARTOON_WORKSPACE="$(pwd)" CARTOON_REPO_ROOT="$(pwd)" pnpm mcp
```

Configs: `integrations/cursor/mcp.json`, `integrations/claude/mcp.json`.

## GitHub Pages demonstration

```bash
pnpm -r --filter './packages/*' build
BASE_URL=/3d-cartoon-using-java-code/ pnpm --filter @cartoon/studio build
```

See [docs/GITHUB-PAGES-DEPLOYMENT.md](docs/GITHUB-PAGES-DEPLOYMENT.md).

## Known limitations

- Characters are stylized procedural meshes (not photoreal / licensed film assets)
- Facial performance is procedural (eyes/mouth), not full facial mocap
- GitHub Pages cannot reach local API/MCP — agent tools need a local or hosted backend
- ChatGPT web and Gemini skill loading vary by product
- Ultra HD depends on machine GPU/CPU capacity

## Security

See [docs/SECURITY.md](docs/SECURITY.md).

## License

MIT — see [LICENSE](LICENSE). Copyright (c) 2026 Neelkant Ekbote.

Third-party notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

## Documentation

- [Premium showcase redesign](docs/PREMIUM-SHOWCASE-REDESIGN.md)
- [Showcase asset pipeline](docs/SHOWCASE-ASSET-PIPELINE.md)
- [Showcase character gallery](docs/SHOWCASE-CHARACTER-GALLERY.md)
- [GitHub Pages deployment](docs/GITHUB-PAGES-DEPLOYMENT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Installation](docs/INSTALLATION.md)
- [Quick start](docs/QUICKSTART.md)
- [Characters](docs/CHARACTER-SYSTEM.md)
- [Rendering](docs/RENDERING.md)
- [MCP](docs/MCP.md)
- [Roadmap](docs/ROADMAP.md)
- [P007 Production Release](docs/P007-PRODUCTION-RELEASE.md)
- [Animation Intelligence](docs/ANIMATION-INTELLIGENCE.md)
- [Jungle Adventure acceptance](docs/ACCEPTANCE-JUNGLE-ADVENTURE.md)
- [Release audit](docs/RELEASE-AUDIT.md)
- [Ops](docs/OPS.md)
- [Release process](docs/RELEASE.md)
- [Contributing](CONTRIBUTING.md)
- [Changelog](CHANGELOG.md)
