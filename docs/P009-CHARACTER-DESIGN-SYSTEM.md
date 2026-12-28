# P009 — Character Design System

## Language

Stylized cartoon — soft materials, readable silhouettes, expressive eyes with sclera/pupil/glint, brows, and a defined mouth. Neutral studio lighting is the catalog default.

## Architecture

| Piece | Path |
| --- | --- |
| Species builders | `packages/character-engine/src/builders.ts` |
| Geometry helpers | `packages/character-engine/src/geometry/helpers.ts` |
| Materials + studio lights | `packages/character-engine/src/materials.ts` |
| Factory | `packages/character-engine/src/create.ts` |
| Rig / expressions / actions | `packages/character-engine/src/rig.ts` |

## Limb groups

- **Bipeds** (human, monkey, gorilla, fantasy, robot, bird): arms → `leftArm`/`rightArm`, legs → `leftLeg`/`rightLeg`.
- **Quadrupeds** (cat, dog, bear, giraffe, lion, elephant, rabbit): **front** legs on arm groups, **rear** on leg groups so walk/wave cycles move limbs.

## Adding a preset

1. Add/extend a species class (do not pile options onto `GenericAnimalRig`).
2. Wire it in `create.ts`.
3. Add defaults in `defaults.ts` and catalog entry if needed.
4. Capture stills with `node scripts/run-showcase-capture.mjs`.
5. Add unit coverage in `tests/unit/character-builders.test.ts`.
