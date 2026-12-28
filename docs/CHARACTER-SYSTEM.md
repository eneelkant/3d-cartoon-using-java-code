# Character system

Procedural characters live in `packages/character-engine`.

## P009 design

- **Species-specific builders** (`CatRig`, `DogRig`, `ElephantRig`, …) — not one shared generic animal mesh.
- **Limb groups** (`leftArm` / `rightArm` / `leftLeg` / `rightLeg` / `tail`) drive walk/wave/dance. Quadrupeds map front legs → arm groups.
- **Materials** — `softMat` / `glossyMat` / `clothMat` plus `createStudioLights` / `createStudioGround` for catalog lighting.
- **Geometry helpers** — `packages/character-engine/src/geometry/helpers.ts` (faces, ears, paws, whiskers, curved tails).

Each character is a `CharacterRig` with head/body groups, eye/mouth meshes, expression drivers, and action timelines (walk, fall, laugh, …).

Identity persists through `characterProfiles` on the project document so the same named character can appear across scenes. See `docs/P009-CHARACTER-DESIGN-SYSTEM.md` and `docs/P009-CHARACTER-ENGINE-CHANGES.md`.
