# Installation

## Prerequisites

- Node.js 22+
- pnpm 10+
- FFmpeg
- espeak-ng (offline TTS for dialogue; procedural tone fallback if missing)
- Chrome/Chromium (for Playwright rendering)

## Setup

```bash
git clone https://github.com/eneelkant/3d-cartoon-using-java-code.git
cd 3d-cartoon-using-java-code
pnpm install
pnpm build
```

## Verify

```bash
pnpm test:unit
pnpm --filter @cartoon/studio dev
```
