# Troubleshooting

| Issue | Fix |
|---|---|
| `esbuild` install blocked | Ensure `pnpm.onlyBuiltDependencies` includes `esbuild`, then `pnpm install` |
| Playwright can't find Chrome | `pnpm exec playwright install chromium` |
| ffmpeg missing | Install FFmpeg and ensure it is on `PATH` |
| Blank viewport | Open a project/demo; check WebGL availability |
| MCP path errors | Set `CARTOON_WORKSPACE` to the repo root |
