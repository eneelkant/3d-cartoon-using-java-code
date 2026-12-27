# P007 — Public Production Release

## Scope

Ship production-ready **local-first** foundations:

- Auth modes + project ACL
- Persistent API project store (shared `data/` workspace)
- Storage adapters (local + S3-compatible stub/fallback)
- Usage metering
- Docker Compose full stack
- Health/ready probes
- Security & ops docs

## Honest hosting claims

| Surface | What it is | What it is not |
| --- | --- | --- |
| GitHub Pages Studio | Static SPA | Not the API, MCP, or render worker |
| `deploy/docker-compose.yml` | API + MCP + Studio proxy | Not a managed cloud SaaS |
| MCP STDIO | Local process tool host | Not remote multi-tenant |

## Auth modes (`CARTOON_AUTH_MODE`)

| Mode | Behavior |
| --- | --- |
| `none` (default) | Open local API; subject = anonymous owner |
| `local` | Email/password + opaque session tokens in `data/auth/users.json` |
| `jwt` | HS256 JWT via `CARTOON_JWT_SECRET` |
| `oauth_stub` | Demo callback that mints users **without** a real IdP — never expose publicly |

Bootstrap admin (optional): `CARTOON_BOOTSTRAP_ADMIN_EMAIL` + `CARTOON_BOOTSTRAP_ADMIN_PASSWORD`.

Roles: `owner` > `admin` > `editor` > `viewer`. Project ACL stored alongside users; creators get `owner` ACL + `owner:<userId>` project tag.

## Storage (`CARTOON_STORAGE_MODE`)

- `local` — files under `$CARTOON_WORKSPACE/data/artifacts`
- `s3` — prefers live endpoint/creds; **without** creds uses namespaced local fallback so Compose still boots

## API surface (new / changed)

- `GET /health`, `GET /ready`
- `GET /auth/mode`, `POST /auth/register|login|logout`, `POST /auth/oauth/stub`, `GET /auth/me`
- `GET|POST /projects`, ACL routes, persisted projects
- `GET /usage`, `GET /storage`, `POST /storage/put`

MCP HTTP adds `GET /ready` (auth + ffmpeg + data dir).

## Compose

```bash
cp deploy/.env.example deploy/.env
# edit secrets
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up --build
```

## Version

Monorepo bumped to **0.2.0** for the production-release train (RC semantics until P008 + acceptance).
