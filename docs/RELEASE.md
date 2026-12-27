# Release process

## Train

| Version | Milestone |
| --- | --- |
| 0.1.x | P001–P006 feature train |
| **0.2.0** | P007 production foundations + P008 animation intelligence (RC) |

Do **not** cut a GitHub “Latest” stable release until release-audit security gates pass (see `docs/RELEASE-AUDIT.md`). Tag `v0.2.0` as a **release candidate** when acceptance is green.

## Checklist before tagging

1. `pnpm ci` green on `main`
2. `pnpm render:smoke` OK (+ ffprobe H.264/AAC)
3. Jungle Adventure acceptance report green (`docs/ACCEPTANCE-JUNGLE-ADVENTURE.md`)
4. API `/ready` and MCP `/ready` OK in Compose (or documented local equivalent)
5. No secrets in tree (`rg` for tokens in configs)
6. SECURITY.md + OPS.md reviewed
7. Changelog entry written
8. `pnpm audit:deps` clean **or** documented exception with upgrade plan

## Changelog fragment (0.2.0)

- `@cartoon/platform`: auth, ACL, storage adapters, usage (serialized + flush), health
- API persists projects; optional auth modes; usage/storage routes
- Docker Compose stack under `deploy/`
- MCP `/ready` probe; **127** tools including `cartoon_animation_*`
- Animation Intelligence layers + Studio workspace
- Docs: P007, P008, SECURITY, OPS, RELEASE, acceptance + release audit
