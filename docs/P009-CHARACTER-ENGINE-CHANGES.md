# P009 — Character Engine Changes

## Summary

Replaced shared generic animal assembly with species-specific builders, softer materials, richer expressions, and a reusable studio lighting kit. Stable character IDs and catalog preset keys are unchanged.

## Geometry

- New helpers: `latheSolid`, `capsuleLimb`, `sphereSolid`, `coneSolid`, `boxSolid`, `torusSolid`, `curveTube`, `eyePair`, `attachCartoonFace`, `attachEars` in `geometry/helpers.ts`.
- Dedicated classes for Cat, Dog, Elephant, Monkey, Bear, Giraffe, Gorilla, Lion, Rabbit, Human, Fantasy (plus Bird/Robot); `GenericAnimalRig` remains a fallback only.
- Quadruped front limbs use arm groups for animation channel compatibility.

## Materials / lighting

- `softMat` / `glossyMat` with lower metalness and controlled roughness.
- `createStudioLights`, `createStudioGround` for catalog and showcase capture.
- Showcase viewer default background `#e8eef5`.

## Expressions / rig

- `CharacterRig.setExpression` drives brows, mouth scale, eyelid squash, and pupil bias (not eye colour alone).
- Viseme / lip-sync paths from P004 preserved on the mouth morph targets / mouth mesh scale path.
- Action clips (idle, walk, run, jump, wave, dance, celebrate, talk, sit, stand) keep prior channel names.

## Compatibility

- `createCharacterFromDefinition` switch maps presets → builders.
- GLB export/import still serializes the assembled `Object3D` tree; no schema break on `CharacterDefinition` IDs.
