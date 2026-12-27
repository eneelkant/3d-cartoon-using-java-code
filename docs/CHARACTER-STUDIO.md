# Character Studio

Character Studio is a dedicated workspace in the studio app (`view: characters`) for creating, customizing, previewing, and exporting library characters.

## Open it

- Dashboard → **Character Studio**
- Studio TopNav → **Characters**

## Features

- Preset gallery (elephant, monkey, bear, giraffe, gorilla, humans, …)
- Real-time Three.js viewport with orbit-ready framing, grid, wireframe, background
- Appearance colors + proportion sliders (live update)
- Animation clip preview (play/pause/stop/loop/speed/scrub) + expression preview
- Natural-language create (deterministic parser, no paid API)
- Save into project `characterProfiles` + MCP disk library (`data/characters/`)
- Export procedural GLB / import GLB metadata
- **Add to current scene** with stable `libraryCharacterId`

## Identity

Library characters use stable IDs. Scene instances reference `libraryCharacterId` so Ellie stays Ellie across scenes. Optional `appearanceOverride` allows scene-local tweaks without forking the library definition.
