# Jungle Adventure — E2E Acceptance Report

**Date:** 2026-12-28 (Asia/Calcutta)  
**Main head verified:** `e7a79cf` (merge of P008 `#11`)  
**Version train:** `0.2.0`

## Prompt

> Create a funny 3D cartoon of an elephant and a monkey in a jungle with a bridge that breaks

## Pipeline result

| Check | Result |
| --- | --- |
| `runProductionPipeline` QC | **PASS** (`issues: []`, iterations: 1) |
| Scene count | **4** |
| Timeline | **17s @ 24fps** |
| Characters | Ellie (`elephant`), Miko (`monkey`) |
| Environment | jungle ×4 |
| `animationIntelligence` field present | yes (default empty — backward compatible) |

### Scenes

| # | Duration | Ellie | Miko |
| --- | --- | --- | --- |
| 1 | 4s | walk | lookAround |
| 2 | 5s | crossBridge | wave |
| 3 | 4s | fall | lookAround |
| 4 | 4s | swim | laugh |

## Render acceptance

| Artifact | Duration | Size | Video | Audio |
| --- | --- | --- | --- | --- |
| `render-output/smoke/film.mp4` | 2.00s | 62 235 B | H.264 | AAC |
| `render-output/elephant-monkey/film.mp4` | 17.00s | 599 130 B | H.264 | AAC |

Commands:

```bash
pnpm render:smoke
pnpm render:example
ffprobe -v error -show_entries format=duration,size:stream=codec_type,codec_name -of json render-output/elephant-monkey/film.mp4
```

## Studio / MCP surface

| Surface | Status |
| --- | --- |
| Dashboard → demo load (e2e) | PASS |
| Film Director generate (e2e) | PASS |
| Character / Dialogue / Render / Agents / Animation Intelligence (e2e) | PASS (9/9) |
| MCP tools registered | **127** (`TOOL_COUNT` = `AGENT_MANIFEST_TOOL_COUNT`) |
| Animation MCP integration | PASS |
| Agent workflow create_film_from_story | PASS |

## Verdict

**ACCEPTED** for release-candidate train `0.2.0` on local-first stack. See `docs/RELEASE-AUDIT.md` for security/ops gates before tagging a GitHub “Latest” stable release.
