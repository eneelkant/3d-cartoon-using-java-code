# Development

```bash
pnpm install
pnpm dev                 # studio
pnpm --filter @cartoon/api dev
pnpm test:watch
pnpm lint:fix
pnpm format
```

Packages are TypeScript ESM. Prefer importing workspace packages by name (`@cartoon/...`).
