# Security

- Zod validation on project/storyboard/render configs
- Path traversal checks in rendering/MCP export paths
- No unrestricted `eval` of AI-generated JavaScript
- Secrets must not be embedded in the studio frontend
- CI includes pattern-based secret scanning and dependency audit
