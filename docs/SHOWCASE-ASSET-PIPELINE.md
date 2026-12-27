# Showcase asset pipeline

How to regenerate original marketing assets for **3D Cartoon Animator Pro** from the procedural character engine and film renderer.

## Principles

- Assets must come from our engine / renderer / Studio screenshots.
- Do not download or redistribute third-party reference media.
- Prefer WebP for stills and short H.264 MP4 (no audio) for motion previews.
- Keep files under `apps/studio/public/showcase/` so Vite + GitHub Pages serve them with `BASE_URL`.

## Character & expression stills

1. Ensure packages build: `pnpm -r --filter './packages/*' build`
2. Capture page + bundle:

```bash
node scripts/run-showcase-capture.mjs
```

This uses Playwright + the local Three.js capture entry (`scripts/showcase-capture-entry.ts`) to write:

- `apps/studio/public/showcase/characters/*.webp`
- `apps/studio/public/showcase/expressions/*.webp`
- `apps/studio/public/showcase/hero/*`
- `apps/studio/public/showcase/og/og-cover.webp`
- animation preview frames encoded to MP4 where the script succeeds

## Film previews

```bash
pnpm render:example
# or shorter smoke
pnpm render:smoke
```

Copy a compressed preview into:

`apps/studio/public/showcase/films/jungle-adventure-preview.mp4`

and a poster frame to `jungle-adventure-poster.webp`.

## Workflow screenshots

Capture real Studio UI (dashboard, Character Studio, Film Director, Dialogue, Render) with Playwright or manual screenshots, then convert:

```bash
ffmpeg -y -i docs/media/dashboard.png -quality 80 apps/studio/public/showcase/workflow/prompt-to-storyboard.webp
```

## GitHub Pages path

Always reference assets via `import.meta.env.BASE_URL` (see `apps/studio/src/showcase/assetUrl.ts`). Never hard-code `/showcase/...` from site root.

## Quality bar

- Re-run captures after character-engine visual changes.
- Inspect stills at 100% — reject blank, clipped, or single-color frames.
- Prefer multi-frame animation encodes over zoomed stills when time allows.
