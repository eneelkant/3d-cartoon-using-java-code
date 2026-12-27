# Storyboard generation

## Deterministic Film Director

`DeterministicFilmDirector` (`packages/storyboard-engine`) parses a natural-language prompt without a paid API:

1. Pick a template (comedy, adventure, animal story, …)
2. Parse duration (`60-second`, `90s`)
3. Assign characters (elephant/monkey/lion/human from keywords)
4. Build beat scenes with actions, environments, and camera instructions
5. Materialize to `ProjectDocument` with film settings + shots

## Templates

See `FILM_TEMPLATES` in `film-templates.ts`. Users can select a template in Film Director UI or pass `templateId` / `genre` to MCP `cartoon_film_create`.

## AI adapter

`AiFilmProvider.generateStoryboard` is optional. When it returns null/undefined, the deterministic path runs.

## Editing

Scenes and shots are editable after generation. Regenerating via MCP with `projectId` replaces storyboard/scenes; Studio UI does not auto-overwrite without an explicit Generate action.
