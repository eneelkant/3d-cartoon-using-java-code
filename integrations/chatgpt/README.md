# ChatGPT / Codex integration

## Status: Partially supported / Experimental

| Surface | Status |
|---|---|
| Agent Skill (`SKILL.md`) | Supported as a portable skill folder |
| Codex local skills (`~/.agents/skills`) | Supported when Codex reads Agent Skills |
| ChatGPT web custom GPTs | Experimental — no identical skill loader; use MCP or paste workflow |
| MCP tools | Supported via `@cartoon/mcp-server` where MCP is available |

## Codex setup

```bash
mkdir -p ~/.agents/skills
cp -R skills/3d-cartoon-animator ~/.agents/skills/
```

## ChatGPT web

ChatGPT web does not load this repository's skill files automatically. Prefer:

1. MCP server connection where supported, or  
2. Following `docs/AGENT-INTEGRATIONS.md` manually in the chat.

Do not assume ChatGPT web, Codex, and API assistants share one integration path.
