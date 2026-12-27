# MCP Tools, Resources, Prompts

## Tools (121)

P004 audio tools include `cartoon_audio_asset_*`, `cartoon_voice_profile_*`, `cartoon_dialogue_*`, `cartoon_audio_track_*`, `cartoon_audio_mix_preview`, `cartoon_subtitle_*`, and `cartoon_film_audio_render`.

P005 production render tools: `cartoon_render_submit`, `cartoon_render_list`, `cartoon_render_get`, `cartoon_render_cancel`, `cartoon_render_retry`, `cartoon_render_prioritize`, `cartoon_render_profiles`, `cartoon_render_validate`, `cartoon_render_preview`, `cartoon_render_history`, `cartoon_render_artifact_list`, `cartoon_render_artifact_get`, `cartoon_render_worker_status`, `cartoon_render_system_status`.

P006 agent tools: `cartoon_agent_capabilities`, `cartoon_agent_workflow_list`, `cartoon_agent_workflow_execute`, `cartoon_agent_workflow_status`, `cartoon_agent_workflow_cancel`, `cartoon_agent_integration_status`, `cartoon_agent_project_context`.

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

### Rendering (legacy + film)

`cartoon_create_render_job`, `cartoon_get_render_job`, `cartoon_list_render_jobs`, `cartoon_cancel_render_job`, `cartoon_render_scene`, `cartoon_render_film`, `cartoon_inspect_render`

### Production rendering (P005)

`cartoon_render_submit`, `cartoon_render_list`, `cartoon_render_get`, `cartoon_render_cancel`, `cartoon_render_retry`, `cartoon_render_prioritize`, `cartoon_render_profiles`, `cartoon_render_validate`, `cartoon_render_preview`, `cartoon_render_history`, `cartoon_render_artifact_list`, `cartoon_render_artifact_get`, `cartoon_render_worker_status`, `cartoon_render_system_status`

### Audio

`cartoon_add_audio_track`, `cartoon_update_audio_track`, `cartoon_add_subtitles`, `cartoon_configure_audio`

### Export

`cartoon_export_video`, `cartoon_export_frames`, `cartoon_export_assets`

### Character library (P002)

`cartoon_character_create`, `cartoon_character_list`, `cartoon_character_get`, `cartoon_character_update`, `cartoon_character_duplicate`, `cartoon_character_delete`, `cartoon_character_customize`, `cartoon_character_set_expression`, `cartoon_character_set_proportions`, `cartoon_character_import`, `cartoon_character_export`, `cartoon_character_preview`, `cartoon_character_assign_animation`, `cartoon_character_list_animations`, `cartoon_character_get_animation`, `cartoon_character_add_to_scene`

### Film Director (P003)

`cartoon_film_create`, `cartoon_film_get`, `cartoon_film_list`, `cartoon_film_update`, `cartoon_film_delete`, `cartoon_film_generate_storyboard`, `cartoon_film_get_storyboard`, `cartoon_film_add_scene`, `cartoon_film_update_scene`, `cartoon_film_delete_scene`, `cartoon_film_reorder_scenes`, `cartoon_film_add_shot`, `cartoon_film_update_shot`, `cartoon_film_reorder_shots`, `cartoon_film_set_camera`, `cartoon_film_set_transition`, `cartoon_film_validate_continuity`, `cartoon_film_preview`, `cartoon_film_render`

### Audio production (P004)

`cartoon_audio_asset_import`, `cartoon_audio_asset_list`, `cartoon_audio_asset_get`, `cartoon_audio_asset_delete`, `cartoon_voice_profile_create`, `cartoon_voice_profile_list`, `cartoon_voice_profile_update`, `cartoon_dialogue_create`, `cartoon_dialogue_update`, `cartoon_dialogue_delete`, `cartoon_dialogue_generate_speech`, `cartoon_dialogue_assign_voice`, `cartoon_dialogue_generate_lipsync`, `cartoon_dialogue_set_emotion`, `cartoon_audio_track_create`, `cartoon_audio_track_update`, `cartoon_audio_mix_preview`, `cartoon_subtitle_generate`, `cartoon_subtitle_export`, `cartoon_film_audio_render`

## Resources

| URI                                                           | Description               |
| ------------------------------------------------------------- | ------------------------- |
| `cartoon://projects`                                          | Project list              |
| `cartoon://projects/{projectId}`                              | Project document          |
| `cartoon://projects/{projectId}/storyboard`                   | Storyboard                |
| `cartoon://projects/{projectId}/scenes`                       | Scene summaries           |
| `cartoon://projects/{projectId}/audio`                        | Audio production          |
| `cartoon://projects/{projectId}/dialogue`                     | Dialogue clips            |
| `cartoon://projects/{projectId}/voice-profiles`               | Voice profiles            |
| `cartoon://characters`                                        | Character library         |
| `cartoon://characters/{characterId}`                          | Character definition      |
| `cartoon://animations`                                        | Animation clips           |
| `cartoon://animations/{animationId}`                          | Animation clip            |
| `cartoon://films`                                             | Film Director projects    |
| `cartoon://films/{projectId}`                                 | Film document             |
| `cartoon://films/{projectId}/storyboard`                      | Film storyboard           |
| `cartoon://films/{projectId}/scenes/{sceneId}`                | Film scene                |
| `cartoon://films/{projectId}/scenes/{sceneId}/shots/{shotId}` | Shot                      |
| `cartoon://render-jobs`                                       | Recent render jobs        |
| `cartoon://render-jobs/{jobId}`                               | Job status                |
| `cartoon://render-profiles`                                   | Production profiles       |
| `cartoon://render-workers`                                    | Local worker registry     |
| `cartoon://render-artifacts`                                  | Artifact list             |
| `cartoon://render-artifacts/{artifactId}`                     | Artifact detail           |
| `cartoon://system/capabilities`                               | Server capability summary |
| `cartoon://system/health`                                     | Health + metrics          |

### Agent ecosystem (P006)

`cartoon_agent_capabilities`, `cartoon_agent_workflow_list`, `cartoon_agent_workflow_execute`, `cartoon_agent_workflow_status`, `cartoon_agent_workflow_cancel`, `cartoon_agent_integration_status`, `cartoon_agent_project_context`

## Prompts (28)

Includes P001–P004 prompts plus P005: `cartoon_diagnose_failed_render`, `cartoon_render_selected_scenes`, `cartoon_generate_production_output` (and updated prepare/optimize render prompts). See `docs/RENDER-MCP.md`.
