# GitHub Pages deployment

Live site: https://eneelkant.github.io/3d-cartoon-using-java-code/

## What Pages hosts

The **Studio SPA** only (`apps/studio` Vite build). It does **not** host:

- the Hono API (`apps/api`)
- MCP STDIO / HTTP server
- render workers

The public homepage is the premium **showcase** view (`view: 'showcase'`). **Launch Studio** switches into the existing dashboard / workspaces. Interactive character preview runs entirely in-browser via procedural generation.

## Workflow

Defined in `.github/workflows/pages.yml`:

1. Install with pnpm
2. Build packages
3. Build studio with `BASE_URL=/3d-cartoon-using-java-code/`
4. Upload `apps/studio/dist` as Pages artifact

## Local Pages build

```bash
pnpm -r --filter './packages/*' build
BASE_URL=/3d-cartoon-using-java-code/ pnpm --filter @cartoon/studio build
```

Preview:

```bash
pnpm --filter @cartoon/studio preview -- --host 127.0.0.1 --port 4173
# open http://127.0.0.1:4173/3d-cartoon-using-java-code/
```

## Path rules

- Vite `base` comes from `BASE_URL`
- Showcase assets use `assetUrl()` / `import.meta.env.BASE_URL`
- Prefer hash sections (`#characters`, `#films`) for deep links that survive refresh on project Pages

## SEO / social

`apps/studio/index.html` sets title, description, theme-color, Open Graph, and Twitter card tags. OG image: `showcase/og/og-cover.webp`.
