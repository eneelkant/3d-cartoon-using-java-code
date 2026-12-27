# MCP Tools, Resources, Prompts

## Tools (45)

### Project management
`cartoon_create_project`, `cartoon_list_projects`, `cartoon_get_project`, `cartoon_update_project`, `cartoon_duplicate_project`, `cartoon_delete_project`, `cartoon_export_project`, `cartoon_import_project`

### Storyboard
`cartoon_generate_storyboard`, `cartoon_get_storyboard`, `cartoon_update_storyboard`, `cartoon_validate_storyboard`

### Scenes
`cartoon_create_scene`, `cartoon_update_scene`, `cartoon_delete_scene`, `cartoon_duplicate_scene`, `cartoon_reorder_scenes`, `cartoon_preview_scene`

### Characters
`cartoon_list_characters`, `cartoon_add_character`, `cartoon_update_character`, `cartoon_remove_character`, `cartoon_configure_character`, `cartoon_set_character_expression`, `cartoon_set_character_action`

### Animation
`cartoon_add_animation`, `cartoon_update_animation`, `cartoon_configure_keyframes`, `cartoon_configure_camera`, `cartoon_configure_lighting`, `cartoon_configure_environment`

### Rendering
`cartoon_create_render_job`, `cartoon_get_render_job`, `cartoon_list_render_jobs`, `cartoon_cancel_render_job`, `cartoon_render_scene`, `cartoon_render_film`, `cartoon_inspect_render`

### Audio
`cartoon_add_audio_track`, `cartoon_update_audio_track`, `cartoon_add_subtitles`, `cartoon_configure_audio`

### Export
`cartoon_export_video`, `cartoon_export_frames`, `cartoon_export_assets`

## Resources

| URI | Description |
|---|---|
| `cartoon://projects` | Project list |
| `cartoon://projects/{projectId}` | Project document |
| `cartoon://projects/{projectId}/storyboard` | Storyboard |
| `cartoon://projects/{projectId}/scenes` | Scene summaries |
| `cartoon://characters` | Character kinds |
| `cartoon://characters/{characterId}` | Default appearance |
| `cartoon://render-jobs/{jobId}` | Job status |
| `cartoon://system/capabilities` | Server capability summary |
| `cartoon://system/health` | Health + metrics |

## Prompts (9)

`cartoon_create_short_film`, `cartoon_create_kids_animation`, `cartoon_create_funny_animal_scene`, `cartoon_create_product_animation`, `cartoon_create_cinematic_scene`, `cartoon_create_character_animation`, `cartoon_create_storyboard`, `cartoon_review_animation`, `cartoon_optimize_render`
