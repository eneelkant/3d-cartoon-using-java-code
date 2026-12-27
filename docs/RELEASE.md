# Release process

## Train

| Version | Milestone |
| --- | --- |
| 0.1.x | P001–P006 feature train |
| **0.2.0** | P007 production foundations (this release) |
| 0.2.x → 0.3 | P008 animation intelligence + acceptance |

Do **not** cut a GitHub “Latest” stable release until P008 acceptance + security gates pass. Tag `v0.2.0` as a production-foundations release candidate if needed.

## Checklist before tagging

1. `pnpm ci` green on `main`
2. `pnpm render:smoke` OK
3. API `/ready` and MCP `/ready` OK in Compose (or documented local equivalent)
4. No secrets in tree (`rg` for tokens in configs)
5. SECURITY.md + OPS.md reviewed
6. Changelog entry written

## Changelog fragment (0.2.0)

- `@cartoon/platform`: auth, ACL, storage adapters, usage, health
- API persists projects; optional auth modes; usage/storage routes
- Docker Compose stack under `deploy/`
- MCP `/ready` probe
- Docs: P007, SECURITY, OPS, RELEASE
