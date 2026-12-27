# Character MCP tools

New library tools (P002) on the existing MCP server:

- `cartoon_character_create` / `list` / `get` / `update` / `duplicate` / `delete`
- `cartoon_character_customize` / `set_expression` / `set_proportions`
- `cartoon_character_import` / `export` (json|glb)
- `cartoon_character_preview`
- `cartoon_character_assign_animation` / `list_animations` / `get_animation`
- `cartoon_character_add_to_scene`

Resources: `cartoon://characters`, `cartoon://characters/{id}`, `cartoon://animations`, `cartoon://animations/{id}`

Prompts: `cartoon_create_character_from_description`, `cartoon_customize_character`, `cartoon_prepare_character_for_film`

Existing scene tools (`cartoon_add_character`, …) remain unchanged.
