# Character system

Procedural characters are built from Three.js primitives under `packages/character-engine`.

Each character is a `CharacterRig` with head/body groups, eye/mouth meshes, expression morphs (scale/rotation), and action timelines (walk, fall, laugh, …).

Identity persists through `characterProfiles` on the project document so the same named character can appear across scenes.
