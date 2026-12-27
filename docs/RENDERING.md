# Rendering

Local pipeline:

1. Materialize project JSON
2. Bundle `render-app` with Vite
3. Playwright Chromium seeks deterministic times and captures PNG frames
4. FFmpeg encodes MP4/WebM; optional P004 audio mix + subtitle burn
5. ffprobe verifies streams

## Presets (CLI)

`preview` 480p · `standard` 720p · `fullHd` 1080p · `high` 1440p · `ultraHd` 4K

## Production profiles (P005)

`preview` · `standard` (1080p) · `high` (1440p) · `ultra` (4K, hardware-gated)

See [RENDER-PROFILES.md](RENDER-PROFILES.md) and [RENDER-ARCHITECTURE.md](RENDER-ARCHITECTURE.md).

```bash
pnpm --filter @cartoon/renderer build
pnpm --filter @cartoon/renderer start -- --example elephant-monkey --preset preview --out render-output/elephant-monkey
# silent: add --no-audio
```

Studio: **Render Dashboard** submits jobs through the MCP HTTP bridge (`/render/*`). Progress is polled from real job state.
