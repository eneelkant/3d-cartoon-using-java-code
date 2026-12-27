# Claude Code integration

## Status: Supported (skill format tested; Claude Code plugin marketplace not required)

## Install

```bash
mkdir -p ~/.claude/skills
cp -R skills/3d-cartoon-animator ~/.claude/skills/
```

Optional plugin-style layout uses the same `SKILL.md`.

## Usage

```
Use 3d-cartoon-animator: create the elephant and monkey jungle adventure, review the storyboard, then render preview 480p.
```

## Notes

- Core generation uses the deterministic mock director without API keys.
- Optional model adapters can replace the director; credentials stay server-side.
