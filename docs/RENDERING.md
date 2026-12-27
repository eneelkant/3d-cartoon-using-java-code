# Rendering

Local pipeline:

1. Materialize project JSON  
2. Bundle `render-app` with Vite  
3. Playwright Chromium seeks deterministic times and captures PNG frames  
4. FFmpeg encodes MP4/WebM and optional WAV bed  

Presets: preview 480p, standard 720p, fullHd 1080p, ultraHd 4K.

```bash
pnpm --filter @cartoon/renderer build
pnpm --filter @cartoon/renderer start -- --example elephant-monkey --preset preview --out render-output/elephant-monkey
```
