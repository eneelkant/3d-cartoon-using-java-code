# Cursor integration

## Status: Supported (tested in this repository)

## Install skill

Copy or link the skill into your Cursor skills path:

```bash
mkdir -p ~/.cursor/skills
ln -s "$(pwd)/skills/3d-cartoon-animator" ~/.cursor/skills/3d-cartoon-animator
```

Project rules are in `.cursor/rules/3d-cartoon-animator.mdc`.

## MCP (optional)

Add to Cursor MCP settings:

```json
{
  "mcpServers": {
    "3d-cartoon-animator-pro": {
      "command": "pnpm",
      "args": ["--filter", "@cartoon/mcp-server", "start"],
      "cwd": "/absolute/path/to/3d-cartoon-using-java-code",
      "env": {
        "CARTOON_WORKSPACE": "/absolute/path/to/3d-cartoon-using-java-code"
      }
    }
  }
}
```

## Example

> Use 3d-cartoon-animator: elephant and monkey jungle bridge comedy, then preview in the studio.
