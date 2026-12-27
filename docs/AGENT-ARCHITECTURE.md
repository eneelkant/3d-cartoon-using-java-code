# Agent Architecture (P006)

Single MCP server (`packages/mcp-server`) is the control plane. No second server.

## Layers

| Layer                | Role                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------- |
| Capability registry  | Versioned manifest via `cartoon_agent_capabilities` / `cartoon://system/capabilities` |
| Workflow templates   | Documented + executable recipes in `agent/workflows.ts`                               |
| Workflow runs        | SQLite `agent-workflows.sqlite` — survive session end                                 |
| Executor             | Composes existing film/character/audio/render handlers                                |
| Integrations catalog | Honest client transport matrix                                                        |
| Studio UI            | Agent Integrations page + optional HTTP `/agent/*` bridge                             |

## Long-running work

Render jobs (P005) and workflow runs persist. Agents poll `cartoon_agent_workflow_status` / `cartoon_render_get`. Do not fake progress.
