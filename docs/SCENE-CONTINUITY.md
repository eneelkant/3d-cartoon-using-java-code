# Scene continuity

`validateFilmContinuity(project)` reports errors and warnings:

- Missing library character references
- Shots exceeding scene duration
- Missing camera focus targets
- Duplicate shot IDs
- Oversized transitions
- Timeline duration mismatch vs scene sum
- Over target duration
- Appearance override divergence (warning)

MCP: `cartoon_film_validate_continuity`  
UI: Film Director → Validate continuity

Character appearance changes belong in the Character Studio library; scene `appearanceOverride` is explicit and warned when divergent.
