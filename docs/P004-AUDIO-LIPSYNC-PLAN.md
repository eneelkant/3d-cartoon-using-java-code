# P004 — Audio Production & Lip-Sync Plan

Date: 2026-12-27  
Base: `main` @ `992eaae` (P003 Film Director merged)  
Branch: `cursor/p004-audio-lipsync-d687`

## Current state

| Area | Finding |
|---|---|
| Audio schema | Basic `AudioClip` / subtitles / masterVolume |
| audio-engine | Procedural PCM SFX + WAV encode + clipGainAt |
| Renderer | Hardcodes `birds` ambience WAV; ignores project clips |
| Facial | Mouth mesh scale/rotate via expressions; no visemes |
| Film Director | Timeline exists; audioNotes unused |
| MCP | Basic add/update audio track + subtitles tools |

## Design decisions

1. Extend `AudioProject` with assets, voice profiles, dialogue clips, tracks, mix settings.
2. TTS via **espeak-ng** (offline WAV) with adapter interface; formant fallback labeled `approximate`.
3. Lip-sync: approximate viseme timeline from text + duration (clearly labeled); blend mouth in `CharacterRig.setViseme`.
4. Mixer: offline PCM mix of procedural + WAV assets with ducking under dialogue.
5. Subtitles: generate from dialogue; export SRT/VTT.
6. Dialogue Studio UI + Film Director audio panel; MCP `cartoon_*` audio tools.
7. Renderer mixes project audio and applies visemes per frame.

## Limitations

- Lip-sync is text-duration approximate unless provider supplies phoneme timings.
- Browser SpeechSynthesis is preview-only (not a downloadable asset).
- No copyrighted music/SFX bundled — procedural + user imports only.
