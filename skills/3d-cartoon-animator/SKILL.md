---
name: 3d-cartoon-animator
description: Create multi-scene 3D cartoon films from natural-language prompts using the 3D Cartoon Animator Pro engine (Three.js, procedural characters, local rendering).
---

# 3D Cartoon Animator Pro — Agent Skill

Use this skill when a user wants a 3D cartoon animation, storyboard, character scene, or exported MP4/WebM film generated with code (not an AI video model).

## Product

**3D Cartoon Animator Pro** turns a prompt into:

1. Structured storyboard JSON  
2. Procedural characters and environments  
3. Multi-scene timeline  
4. Interactive preview  
5. Local deterministic render (Playwright + FFmpeg)

Tagline: *From a simple prompt to a complete animated cartoon film.*

## Workflow

1. **Discover capabilities** — `cartoon_agent_capabilities` / `cartoon://system/capabilities` (do not invent unsupported client features).
2. **Understand the prompt** — characters, setting, beats, tone, camera wishes, audio.
3. **Prefer composable tools** — or `cartoon_agent_workflow_execute` (e.g. `create_film_from_story`).
4. **Generate / refine storyboard** — Film Director tools or workflow steps.
5. **Dialogue & audio** — P004 tools; lip-sync is approximate unless phoneme alignment is available.
6. **Validate continuity** — then `cartoon_render_submit` (P005) or workflow `submit_render`.
7. **Poll long jobs** — `cartoon_agent_workflow_status` / `cartoon_render_get` (jobs persist across sessions).
8. **Never claim success** without a playable artifact / ffprobe metadata.

## Commands

```bash
pnpm install
pnpm dev                 # studio UI
pnpm render:example      # elephant-monkey demo MP4
pnpm mcp                 # MCP server (stdio)
pnpm test
```

## Storyboard schema (v1)

Each scene includes: id, title, description, duration, environment, characters, positions, actions, camera instructions, lighting notes, transitions, audio notes, timeline notes.

## Characters

Procedural kinds: elephant, monkey, lion, tiger, dog, cat, rabbit, bird, human, robot, fantasy.

Actions: idle, walk, run, jump, fall, dance, wave, lookAround, sit, laugh, crossBridge, swim, climb.

Expressions: neutral, happy, sad, surprised, angry, laughing, scared, curious.

Do **not** claim full skeletal rigging or realistic lip sync unless those systems are present and tested.

## Rendering

- Presets: preview 480p, standard 720p, fullHd 1080p, ultraHd 4K  
- Formats: MP4, WebM, PNG sequence, project archive  
- Engine is deterministic: same time → same frame  

## Safety

- Validate all inputs with Zod schemas.  
- Restrict filesystem access to the workspace.  
- Never execute arbitrary AI-generated JavaScript in the host.  
- Never expose API secrets to the browser.

## MCP tools

`create_project`, `generate_storyboard`, `create_scene`, `add_character`, `update_character`, `configure_animation`, `configure_camera`, `configure_lighting`, `preview_scene`, `render_scene`, `render_animation`, `export_project`, `inspect_render`

## Example prompt

Create a funny 3D cartoon animation of an elephant and a monkey in a jungle. The elephant crosses a wooden bridge, the bridge breaks, the elephant falls into the river and the monkey laughs.
