# Audio Timeline

Extends the P003 film timeline with dialogue clips and `audio.clips` (music / sfx / ambiance / voice). Mixer tracks (`audio.tracks`) support volume, mute, and solo.

Preview and FFmpeg render share the same global time model (`totalFilmDuration` / scene local time). Dialogue ducking attenuates non-dialogue PCM while dialogue windows are active (`mix.dialogueDuckDb`, default −9 dB).

Waveform display in the studio is a simplified clip list (PARTIAL full waveform UI).
