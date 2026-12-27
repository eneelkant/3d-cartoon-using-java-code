# Animation Intelligence (P008)

Additive facial, IK, retarget, and acting layers on top of the existing procedural clip/action system.

## Compatibility

- Existing `AnimationClipId` values and `Action` enums are unchanged.
- Projects without `animationIntelligence` continue to play exactly as before.
- Dialogue lipsync still wins over acting/facial layers when present.

## Precedence

1. Dialogue expression + viseme  
2. Acting cues  
3. Animation layers (facial / action)  
4. Character instance action / expression  
5. Procedural IK targets (applied after base pose)

## Project state

`project.animationIntelligence`:

- `layers[]` — timed modulation (expression/action/weight)
- `ikTargets[]` — limb aim targets (`leftArm` … `tail`)
- `retargetMaps[]` — kind→kind action remaps
- `actingCues[]` — timed gesture/emphasis/reaction

## Engine API

- `evaluateCharacterAnimation(rig, instance, time, options)` — studio + renderer
- `previewAnimationState(...)` — JSON-only MCP/UI preview
- `evaluateCharacterTracks(timeline, characterId, time)` — timeline-engine

## MCP tools

| Tool | Purpose |
| --- | --- |
| `cartoon_animation_list_layers` | List layers / IK / cues / maps |
| `cartoon_animation_upsert_layer` | Create/update layer |
| `cartoon_animation_set_ik_target` | Limb IK target |
| `cartoon_animation_retarget_clip` | Retarget map between kinds |
| `cartoon_animation_add_acting_cue` | Timed acting cue |
| `cartoon_animation_preview` | JSON compose preview (no GPU) |

## Studio

Dashboard → **Animation Intelligence** (`view: 'animation'`).
