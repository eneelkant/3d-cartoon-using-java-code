# Lip-Sync & Visemes

Initial viseme set: rest, AI, E, O, U, FV, MBP, L, WQ, CH, TH, DTN, KG, SZ.

`generateApproximateLipSync(text, duration)` builds timed events from grapheme weights. Method is labeled **`approximate`** — not phoneme-aligned unless a provider supplies timings.

`CharacterRig.setViseme` blends mouth open/width without wiping expression brows/eyes. Preview (Film Director) and final renderer apply `dialoguePlaybackAt` each frame.

**PARTIAL:** Accurate phoneme alignment requires a provider that emits phoneme/viseme timestamps.
