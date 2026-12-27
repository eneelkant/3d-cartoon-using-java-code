# Security

## Threat model (local-first)

This product is designed to run on a trusted workstation or a privately operated Compose stack. It is **not** a hardened multi-tenant SaaS by default.

### Trust boundaries

1. **Studio (Pages / static)** — public read of frontend assets only.
2. **API** — project CRUD, optional auth; binds to loopback unless you publish a port.
3. **MCP HTTP** — requires `CARTOON_MCP_API_TOKEN` or JWT JWKS; never treat session IDs as auth.
4. **Workspace disk** — `$CARTOON_WORKSPACE/data` holds projects, auth, usage, artifacts.

## Required production controls

- Set strong `CARTOON_MCP_API_TOKEN` and `CARTOON_JWT_SECRET` (or disable JWT).
- Prefer `CARTOON_AUTH_MODE=local` or `jwt`; never `oauth_stub` on the public internet.
- Do not commit `.env` files; use `deploy/.env.example` as a template only.
- Restrict MCP `CARTOON_MCP_ALLOWED_ORIGINS` / hosts when exposing beyond localhost.
- Keep render concurrency and body limits at defaults unless capacity-tested (`CARTOON_MCP_MAX_*`).
- Run Compose services as non-root (images already use uid 10001).

## Explicitly out of scope (P007)

- Full OAuth/OIDC IdP integration
- Live AWS SDK S3 multipart (adapter stub + local fallback shipped)
- Fine-grained network policies / WAF
- Claiming GitHub Pages is a full-stack backend

## Secrets hygiene

- No secrets in client MCP JSON samples — placeholders only.
- Password hashes use Node `scrypt` with per-user salt.
- Tokens compared with timing-safe equality on MCP shared bearer auth.
