# MCP Tools, Resources, Prompts

## Tools (100)

P004 audio tools include `cartoon_audio_asset_*`, `cartoon_voice_profile_*`, `cartoon_dialogue_*`, `cartoon_audio_track_*`, `cartoon_audio_mix_preview`, `cartoon_subtitle_*`, and `cartoon_film_audio_render`.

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

### Character library (P002)

`cartoon_character_create`, `cartoon_character_list`, `cartoon_character_get`, `cartoon_character_update`, `cartoon_character_duplicate`, `cartoon_character_delete`, `cartoon_character_customize`, `cartoon_character_set_expression`, `cartoon_character_set_proportions`, `cartoon_character_import`, `cartoon_character_export`, `cartoon_character_preview`, `cartoon_character_assign_animation`, `cartoon_character_list_animations`, `cartoon_character_get_animation`, `cartoon_character_add_to_scene`

### Film Director (P003)

`cartoon_film_create`, `cartoon_film_get`, `cartoon_film_list`, `cartoon_film_update`, `cartoon_film_delete`, `cartoon_film_generate_storyboard`, `cartoon_film_get_storyboard`, `cartoon_film_add_scene`, `cartoon_film_update_scene`, `cartoon_film_delete_scene`, `cartoon_film_reorder_scenes`, `cartoon_film_add_shot`, `cartoon_film_update_shot`, `cartoon_film_reorder_shots`, `cartoon_film_set_camera`, `cartoon_film_set_transition`, `cartoon_film_validate_continuity`, `cartoon_film_preview`, `cartoon_film_render`

## Resources

| URI                                                           | Description               |
| ------------------------------------------------------------- | ------------------------- |
| `cartoon://projects`                                          | Project list              |
| `cartoon://projects/{projectId}`                              | Project document          |
| `cartoon://projects/{projectId}/storyboard`                   | Storyboard                |
| `cartoon://projects/{projectId}/scenes`                       | Scene summaries           |
| `cartoon://characters`                                        | Character kinds           |
| `cartoon://characters/{characterId}`                          | Default appearance        |
| `cartoon://films`                                             | Film Director projects    |
| `cartoon://films/{projectId}`                                 | Film document             |
| `cartoon://films/{projectId}/storyboard`                      | Film storyboard           |
| `cartoon://films/{projectId}/scenes/{sceneId}`                | Film scene                |
| `cartoon://films/{projectId}/scenes/{sceneId}/shots/{shotId}` | Shot                      |
| `cartoon://render-jobs/{jobId}`                               | Job status                |
| `cartoon://system/capabilities`                               | Server capability summary |
| `cartoon://system/health`                                     | Health + metrics          |

## Prompts (18)

Includes P001/P002 prompts plus: `cartoon_create_film_from_story`, `cartoon_generate_cinematic_storyboard`, `cartoon_improve_camera_directions`, `cartoon_review_scene_continuity`, `cartoon_optimize_film_duration`, `cartoon_prepare_film_for_rendering`
