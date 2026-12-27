# Dialogue System

Dialogue clips live in `project.audio.dialogue` and link to P002 character IDs (`characterId` / `libraryCharacterId`) and optional P003 `sceneId` / `shotId`.

Fields: stable id, text, voice profile, audio asset, start/duration, playback rate, volume, language, emotion, subtitle text, lip-sync, speech source (`tts` | `recording` | `browser-preview` | `placeholder`).

**Dialogue Studio** (studio UI) edits clips, assigns voices, browser-previews speech (not downloadable), uploads recording metadata, generates approximate lip-sync, places SFX/music, and exports SRT/VTT.

MCP: `cartoon_dialogue_*`, `cartoon_dialogue_generate_speech` (espeak WAV), `cartoon_dialogue_generate_lipsync`.
