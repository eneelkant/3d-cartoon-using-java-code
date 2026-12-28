# P009 — Character Visual QA

## Capture protocol

Identical framing for catalog stills:

- Camera: `(0, 1.05, 2.55)` looking at `(0, 0.72, 0)`
- Resolution: 512×512 WebP
- Lighting: soft key + fill + rim + hemisphere (`createStudioLights`)
- Background: `#e8eef5`, studio ground `#cfd6e0`
- Entry: `scripts/showcase-capture-entry.ts` via `node scripts/run-showcase-capture.mjs`

## Before / after

| Preset | Before | After |
| --- | --- | --- |
| Cat | `docs/media/p009/before/cat.webp` | `apps/studio/public/showcase/characters/cat.webp` |
| Dog | `docs/media/p009/before/dog.webp` | `apps/studio/public/showcase/characters/dog.webp` |
| Elephant | (prior showcase) | `…/elephant.webp` |
| Monkey | (prior showcase) | `…/monkey.webp` |
| Bear | (prior showcase) | `…/bear.webp` |
| Giraffe | (prior showcase) | `…/giraffe.webp` |
| Gorilla | `docs/media/p009/before/gorilla.webp` | `…/gorilla.webp` |
| Lion | `docs/media/p009/before/lion.webp` | `…/lion.webp` |
| Rabbit | `docs/media/p009/before/rabbit.webp` | `…/rabbit.webp` |
| Human | `docs/media/p009/before/human.webp` | `…/human.webp` |
| Fantasy | `docs/media/p009/before/fantasy.webp` | `…/fantasy.webp` |

Sheet composites: `character-sheet.webp`, `character-turnarounds.webp`, `character-expressions.webp`, `character-actions.webp`.

## Checklist (catalog stills)

| Check | Status |
| --- | --- |
| Studio BG (not navy void) | PASS |
| Soft contact shadow | PASS |
| Species silhouette distinct | PASS |
| Eyes / muzzle present | PASS |
| Feet contact ground | PASS (majority) |
| No detached limbs at rest | PASS |
| Mane / trunk / ears / wings identifiable | PASS |
| Production film quality | PARTIAL — still stylized procedural, not film hero meshes |

## Known issues

- Lion mane is clustered spheres, not groomed cards.
- Rabbit face features read small at catalog distance.
- Some quadruped walk cycles remain stylized (front limbs on arm channels).
