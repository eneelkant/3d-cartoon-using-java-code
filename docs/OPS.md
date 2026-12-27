# Operations

## Health probes

| Service | Liveness | Readiness |
| --- | --- | --- |
| API | `GET /health` | `GET /ready` (writable data dir) |
| MCP HTTP | `GET /health` | `GET /ready` (data dir + ffmpeg + auth configured) |
| Studio (Compose) | nginx `/` | same |

Compose files wire Docker `HEALTHCHECK` to `/ready` for API/MCP.

## Data layout

```
$CARTOON_WORKSPACE/data/
  projects/          # API + MCP project JSON
  auth/users.json    # users, sessions, ACL
  usage/usage.json   # metering events
  artifacts/         # local storage adapter
  s3-fallback/       # when CARTOON_STORAGE_MODE=s3 without live creds
```

Back up the entire `data/` volume. SQLite-style stores from earlier milestones (jobs/artifacts under MCP) also live under `data/` when using the MCP workspace helpers.

## Compose lifecycle

```bash
docker compose -f deploy/docker-compose.yml --env-file deploy/.env up --build -d
docker compose -f deploy/docker-compose.yml ps
docker compose -f deploy/docker-compose.yml logs -f api mcp
docker compose -f deploy/docker-compose.yml down
```

## Usage metering

`GET /usage` on the API returns totals (admins see all users; others see self). Metrics include `api_request`, `project_create`, `auth_login`, `storage_bytes`. Events cap ~10k rows on disk for local-first safety.

## Upgrade notes

1. Stop writers.
2. Backup `data/`.
3. Pull new image / rebuild.
4. Confirm `/ready` 200 before routing traffic.
