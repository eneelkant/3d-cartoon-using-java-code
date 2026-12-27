# Character data model

## CharacterDefinition (library)

Versioned editable identity: `id`, `version`, `name`, `kind`, `category`, `tags`, `appearance` (colors, proportions, facial, humanPreset), defaults, `source` (`procedural` | `imported`), timestamps.

Serialized as:

```json
{ "format": "cartoon-character-pro", "version": 1, "character": { ... } }
```

## CharacterInstance (scene)

Scene-local placement + performance state. Optional `libraryCharacterId` links to the library. Optional `appearanceOverride` for scene-only diffs.

## Resolution

`resolveInstanceAppearance(instance, library)` merges library → instance.appearance → override.

## Migration

`migrateCharacter` / Zod defaults keep older profile objects loadable.
