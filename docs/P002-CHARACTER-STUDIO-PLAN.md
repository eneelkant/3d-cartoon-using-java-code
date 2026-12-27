# P002 — Character Studio Plan

Date: 2026-12-27  
Base: `main` @ `7fc1b12` (production MCP merged)  
Branch: `cursor/p002-character-studio-d687`

## Current state (audit)

| Area             | Finding                                                                                           |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| Character engine | Procedural Three.js rigs: elephant, monkey, generic animals, human, robot, bird, fantasy          |
| Schema           | `CharacterInstance` (scene-local) + thin `CharacterProfile` (id/kind/name/appearance)             |
| Studio UI        | Left panel adds kinds into scenes; Right panel edits action/expression only — no Character Studio |
| Persistence      | Profiles live on `ProjectDocument.characterProfiles`; no dedicated library store                  |
| Identity         | Scene instances copy appearance; no stable `libraryCharacterId` link                              |
| Animation        | Procedural action switch in `CharacterRig.applyAction` — not clip library                         |
| Facial           | Basic eye/mouth scale in `setExpression`                                                          |
| GLB              | Not present                                                                                       |
| MCP              | Scene-level add/update/configure/expression/action tools exist                                    |

## Design decisions

1. **Extend** `@cartoon/shared-types` with versioned `CharacterDefinition` (library identity) and richer proportions/facial fields; keep `CharacterInstance` backward compatible via optional `libraryCharacterId`.
2. **Reuse** `packages/character-engine` — modularize presets/animation/facial/serialization without a second package.
3. **Character library** persisted under workspace `data/characters/*.json` (MCP) and mirrored into project profiles; studio uses project + local library helpers.
4. **Shared vs override:** Scene instances reference `libraryCharacterId`; appearance from library unless `appearanceOverride` is set.
5. **Animations:** Declarative clip registry (`AnimationClipDefinition`) mapped onto existing `Action` enum + new clips (`celebrate`, `cry`, `stand`, `turn`).
6. **GLB:** `GLTFLoader` / `GLTFExporter` from `three/addons` for supported procedural exports and display-only imports (no auto-rig claim).
7. **UI:** New view `characters` with dedicated viewport + editors; link from TopNav.
8. **MCP:** Add `cartoon_character_*` library tools alongside existing scene tools; do not break P001 tools.
9. **NL create:** Deterministic keyword parser → preset + appearance (no paid API).

## Phases

1. Schema + migration + library store
2. Engine presets (bear/giraffe/gorilla + human variants), proportions, facial, clips
3. Character Studio UI
4. Scene identity wiring
5. GLB import/export
6. MCP tools/resources/prompts
7. Tests + docs + PR

## Out of scope / limitations (documented)

- Full skeletal bone export for every procedural mesh
- Auto-rigging arbitrary imported GLBs
- Advanced IK solvers
- Paid LLM character generation

## Success metrics

≥5 complete presets, save/restore, multi-scene identity, core clips + expressions, GLB round-trip for procedural, MCP tools tested, CI green.
