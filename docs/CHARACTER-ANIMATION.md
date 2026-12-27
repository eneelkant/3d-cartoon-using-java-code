# Character animation & facial

## Clips

Declarative registry in `packages/character-engine/src/animation/clips.ts`.

Core clips: idle, walk, run, jump, wave, dance, sit, stand, turn, lookAround, laugh, cry, fall, celebrate.

Each clip maps to an `Action` driven by `CharacterRig.applyAction` (procedural). `wave` is documented for biped-compatible kinds.

## Facial

`CharacterRig.setExpression` drives eyes, mouth, brows. Expressions: neutral, happy, sad, surprised, angry, laughing, scared, curious, crying, sleepy. Optional blink in `update`.

Designed so phoneme/lip-sync can plug into mouth morphs later without rewriting the rig API.
