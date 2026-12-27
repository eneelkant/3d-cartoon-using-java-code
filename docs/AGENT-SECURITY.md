# Agent Security

- No secrets in client configs or MCP resources — placeholders only (`${CARTOON_MCP_API_TOKEN}`).
- HTTP MCP requires Bearer + `cartoon:tools` scope.
- Workspace sandbox rejects path traversal; no arbitrary shell from agent inputs.
- Rate limits, body size, render concurrency via `CARTOON_MCP_*` env.
- Workflow/audit events use structured logs without tokens or passwords.
- Compact `cartoon_agent_project_context` omits credentials and absolute filesystem paths.
