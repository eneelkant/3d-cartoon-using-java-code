# Agent integrations

Portable skill: `skills/3d-cartoon-animator/SKILL.md`

| Agent                 | MCP               | Primary transport   | Verified live in-repo | Notes                                 |
| --------------------- | ----------------- | ------------------- | --------------------- | ------------------------------------- |
| Cursor                | Yes               | STDIO               | Yes                   | `integrations/cursor/mcp.json`        |
| Claude Code / Desktop | Yes               | STDIO               | Yes                   | Confirm Desktop remote MCP separately |
| ChatGPT / Codex       | Product-dependent | Often HTTP / manual | No                    | Do not claim universal skill loader   |
| Gemini                | Product-dependent | Manual / HTTP       | No                    | Verify current Google docs            |

Capability discovery: `cartoon_agent_capabilities` · `cartoon://system/capabilities` · `cartoon://system/integrations`

Workflows: `docs/AGENT-WORKFLOWS.md` · tools `cartoon_agent_workflow_*`

Guides: `docs/AGENT-CLIENT-CONFIGURATION.md` · `docs/MCP-TRANSPORTS.md` · `docs/AGENT-SECURITY.md`
