# Installation

## Prerequisites

- Node.js 22+
- pnpm 10+
- FFmpeg
- espeak-ng (offline TTS for dialogue; procedural tone fallback if missing)
- Chrome/Chromium (for Playwright rendering)

## Setup

```bash
git clone https://github.com/eneelkant/3d-cartoon-using-java-code.git
cd 3d-cartoon-using-java-code
pnpm install
pnpm build
```

## Environment (render)

| Variable                             | Default         | Purpose                     |
| ------------------------------------ | --------------- | --------------------------- |
| `CARTOON_WORKSPACE`                  | cwd             | Project + job storage root  |
| `CARTOON_MCP_MAX_CONCURRENT_RENDERS` | `1`             | Local worker concurrency    |
| `CARTOON_MCP_MAX_WIDTH` / `HEIGHT`   | `2560` / `1440` | Profile gate (raise for 4K) |
| `CARTOON_MCP_MAX_RENDER_SECONDS`     | `30`            | Per-job duration cap        |
| `CARTOON_MCP_MAX_RENDER_RETRIES`     | `2`             | Auto-retry bound            |
| `CARTOON_MCP_RENDER_TIMEOUT_MS`      | `600000`        | Worker / lease timeout      |

See `docs/RENDER-ARCHITECTURE.md`.

## Verify

```bash
pnpm test:unit
pnpm render:smoke
pnpm --filter @cartoon/studio dev
```
