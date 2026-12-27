# Film data model

P003 layers film semantics on `ProjectDocument` without breaking P001/P002 scenes.

## Film settings (`project.film`)

- `schemaVersion`, title, description, genre
- `targetDuration`, aspect ratio, fps (24|30), resolution
- `visualStyle`, `templateId`, `continuityCheckedAt`

## Scenes

`SceneConfig` gains:

- `shots: FilmShot[]`
- `timeOfDay`, `weather`
- `transitionInEffect` / `transitionOutEffect` (`type`, `duration`, `easing`)
- Props may carry `libraryPropId` for cross-scene identity

## Shots

Each `FilmShot` has stable id, shot type, camera movement, timing, optional character focus, framing overrides, and animation refs.

## Characters

Scene instances should set `libraryCharacterId` (P002) so Ellie stays Ellie across scenes.

## Materialization

`DeterministicFilmDirector` → `StoryboardDocument` → `storyboardToProject` expands shots via `shotsToCameraConfig` into `CameraConfig.keyframes`.
