# Release Audit — 0.2.0 RC

**Date:** 2026-12-28 (Asia/Calcutta)  
**Repository:** `eneelkant/3d-cartoon-using-java-code`  
**Main SHA:** `e7a79cf27f3123c73cf15b0956cae9336cc3518b`  
**Milestone train:** P001–P008 complete on `main`

## Milestone merges

| Milestone | PR | Merge / head |
| --- | --- | --- |
| P005 Production Rendering | `#7` | `09b7e92` |
| P006 Agent Ecosystem | `#9` | `9718dcd` |
| P007 Production Release | `#10` | `4765d54` |
| P008 Animation Intelligence (+ usage fix) | `#11` | `e7a79cf` |

## Gate checklist

| # | Gate | Result |
| --- | --- | --- |
| 1 | `pnpm run ci` on post-merge tree | **PASS** |
| 2 | Unit tests | **71 PASS** |
| 3 | Integration tests | **18 PASS** |
| 4 | Playwright e2e | **9 PASS** |
| 5 | `pnpm render:smoke` + ffprobe | **PASS** (H.264 + AAC) |
| 6 | `pnpm render:example` Jungle Adventure | **PASS** (17s H.264 + AAC) |
| 7 | Jungle Adventure pipeline QC | **PASS** — see `ACCEPTANCE-JUNGLE-ADVENTURE.md` |
| 8 | MCP `TOOL_COUNT` sync | **127 / 127** |
| 9 | Secrets in tree | **PASS** — only placeholders in `deploy/.env.example` + test passwords |
| 10 | SECURITY.md / OPS.md / RELEASE.md present | **PASS** |
| 11 | Honest hosting claims (Pages ≠ full stack) | **PASS** |
| 12 | `pnpm audit:deps` (prod high) | **FAIL (pre-existing)** — Zod `<4.6.6` GHSA-mrhx-c7xc-m3w5 |

## Semver recommendation

| Tag | Recommendation |
| --- | --- |
| `v0.2.0` | **Release candidate** — production foundations + animation intelligence on local/Compose |
| GitHub “Latest” stable | **Defer** until Zod advisory is resolved (upgrade path or documented exception) and any remaining security review sign-off |

## Honest product claims

| Claim | Status |
| --- | --- |
| Prompt → storyboard → multi-scene project | True |
| Local deterministic render (Playwright + FFmpeg) | True |
| MCP STDIO + Streamable HTTP | True |
| Optional API auth / ACL / usage | True |
| Docker Compose full stack | True |
| GitHub Pages = full backend | **False** — SPA only |
| `oauth_stub` = production IdP | **False** |
| Live AWS S3 without SDK wiring | **False** — local fallback |
| Full facial mocap / production IK solver | **False** — procedural cartoon layers |

## Residual risks

1. Prod dependency audit: Zod collection DoS advisory (high) — not introduced by P008; upgrade to Zod 4 is a separate migration.
2. Animation IK is procedural aim, not CCD/FABRIK.
3. Timeline character tracks are evaluated for intelligence preview; most demos still drive from instance `action` windows.
4. Compose images require operator-supplied secrets via `deploy/.env`.

## Sign-off

| Role | Decision |
| --- | --- |
| Engineering acceptance (Jungle Adventure) | **Accepted** |
| Release candidate `0.2.0` | **Ready to tag as RC** (not Latest) |
| Stable GitHub Latest | **Blocked** on audit:deps / security follow-up |
