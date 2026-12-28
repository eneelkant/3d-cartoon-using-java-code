# P009 — Character Sheet Generation

## Command

```bash
node scripts/run-showcase-capture.mjs
```

This builds `scripts/showcase-capture-entry.ts` with esbuild, launches Chromium via Playwright, and writes WebP/MP4 under `apps/studio/public/showcase/`.

## Outputs

| Asset | Path |
| --- | --- |
| Per-species stills | `apps/studio/public/showcase/characters/{preset}.webp` |
| Expression stills | `apps/studio/public/showcase/expressions/{preset}-{expr}.webp` |
| Animation posters | `apps/studio/public/showcase/animations/{preset}-{action}.webp` |
| Animation MP4s | `apps/studio/public/showcase/animations/{preset}-{action}.mp4` |
| Sheet collage | `…/characters/character-sheet.webp` |
| Turnaround collage | `…/characters/character-turnarounds.webp` |
| Expression collage | `…/characters/character-expressions.webp` |
| Action collage | `…/characters/character-actions.webp` |

Sheet collages are composed with ffmpeg from the captured stills (studio `#e8eef5` background).

## Framing

Capture entry uses `createStudioLights` + `createStudioGround` and a fixed camera for catalog consistency. Do not substitute uploaded before-state references as final artwork.
