# Audio Architecture

P004 extends the project document `audio` block (`AudioProject`) with assets, voice profiles, dialogue clips, mixer tracks, and mix settings. The `@cartoon/audio-engine` package owns:

| Module | Role |
|---|---|
| `assets` | Extension/MIME/size validation; sandbox-relative paths only |
| `voices` | Default cartoon voice profiles (espeak) |
| `tts-espeak` | Offline TTS via `espeak-ng` → WAV |
| `visemes` | Approximate text→viseme lip-sync |
| `mixer` | Offline PCM mix + dialogue ducking |
| `procedural` | Copyright-free SFX PCM |
| `subtitles` | Dialogue → cues; SRT/VTT export |
| `dialogue-playback` | Timeline → face state for preview/render |
| `browser` | Browser-safe export (no Node TTS/fs) |

Renderer CLI mixes project clips + TTS WAVs, then muxes with FFmpeg. Silent render remains available via `--no-audio`.
