# P003 — Film Director Plan

Date: 2026-12-27  
Base: `main` @ `957f3ea` (P002 Character Studio merged)  
Branch: `cursor/p003-film-director-d687`

## Current state (audit)

| Area          | Finding                                                                     |
| ------------- | --------------------------------------------------------------------------- |
| Project model | `ProjectDocument` with scenes, timeline, storyboard, characterProfiles      |
| Storyboard    | DeterministicMockDirector → StoryboardDocument → storyboardToProject        |
| Shots         | Storyboard camera instructions only; no first-class FilmShot on SceneConfig |
| Camera        | Scene-level `CameraConfig` keyframes; limited shot enum                     |
| Transitions   | Enum `cut\|fade\|dissolve\|wipe` without duration; not rendered             |
| Continuity    | No validator for library IDs / broken refs                                  |
| Environments  | jungle, river, city, ocean, studio, fantasyForest, desert, mountain         |
| Studio UI     | dashboard / new / studio / characters — no Film Director view               |
| MCP           | P001 project/render + P002 character tools                                  |
| Renderer      | Scene-local time; remounts on scene change; no transition FX                |

## Design decisions

1. **Film layer on ProjectDocument** — add optional `film` settings + per-scene `shots[]` and transition configs; render path stays ProjectDocument-based.
2. **Camera director** — expand `FilmShot` (shot type + movement) into smooth `CameraKeyframe[]` with boundary blending.
3. **Deterministic FilmDirector** — NL parser + templates (comedy, adventure, animal story, …); optional AI adapter interface; no paid API required.
4. **P002 identity** — storyboard characters use libraryCharacterId / stable profile IDs; continuity validator checks refs.
5. **Transitions in render** — fade/crossfade overlay during transition windows so preview and MP4 match.
6. **MCP** — `cartoon_film_*` tools on existing server; do not break P001/P002.
7. **UI** — new `director` view: project panel, storyboard, viewport, timeline, inspector.

## Phases

1. Schema + camera director + continuity
2. Film storyboard generator + templates
3. Timeline helpers + transition timing
4. Renderer transition FX
5. Film Director UI
6. MCP tools/resources/prompts
7. Tests + docs + PR

## Limitations (documented)

- Dissolve/wipe approximate via fade overlay in v1
- Drag-and-drop ordering via move up/down controls if DnD libraries absent
- Shot-level isolated render scopes to scene-range jobs

## Success metrics

Editable multi-scene film from NL story, P002 character reuse, continuity validation, camera shot library, timeline playback, transitions in MP4, MCP film tools, CI green.
