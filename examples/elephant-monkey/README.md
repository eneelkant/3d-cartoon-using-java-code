# Elephant and Monkey Jungle Adventure

Canonical demo for **3D Cartoon Animator Pro**.

## Prompt

> Create a funny 3D cartoon animation of an elephant and a monkey in a jungle. The elephant crosses a wooden bridge, the bridge breaks, the elephant falls into the river and the monkey laughs. Add cinematic camera movements, funny facial expressions, colorful lighting and sound effects.

## Scenes

1. Jungle Approach  
2. Bridge Crossing  
3. Bridge Breaks  
4. Monkey Laughs  

## Generate & render

```bash
pnpm install
pnpm --filter @cartoon/renderer build
pnpm render:example
```

Output: `render-output/elephant-monkey/film.mp4`

## Open in studio

```bash
pnpm dev
```

Then click **Open Elephant & Monkey demo**.
