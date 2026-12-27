# Film timeline

`packages/timeline-engine/src/film-timeline.ts` is the shared timing model for preview and render.

## Helpers

- `secondsToFrame` / `frameToSeconds`
- `totalFilmDuration` / `buildSceneWindows` / `sceneAtGlobalTime`
- `resolveTransitionEffect` / `buildTransitionWindows`
- `transitionOverlayOpacity` — black fade overlay for fade/dissolve/wipe
- `syncTimelineDuration` — aligns `timeline.duration` to scene sum

## Render integration

`apps/renderer/src/render-app.ts` applies `transitionOverlayOpacity` each frame so MP4 output includes transitions (not UI-only).

## FPS

Film settings support 24 and 30 fps; renderer presets remain the source of output resolution.
