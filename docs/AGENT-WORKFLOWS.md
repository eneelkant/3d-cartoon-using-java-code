# Agent Workflows

Executable via `cartoon_agent_workflow_execute`.

| ID                                | Key inputs                            | Outputs                              |
| --------------------------------- | ------------------------------------- | ------------------------------------ |
| create_film_from_story            | story                                 | projectId, renderJobId               |
| create_character_from_description | description                           | characterId                          |
| create_character_animation        | characterId, animationId              | characterId                          |
| generate_storyboard               | prompt                                | projectId                            |
| edit_scene_camera                 | projectId, sceneId, shotId            | sceneId                              |
| write_dialogue                    | projectId, characterId, text          | dialogueId                           |
| assign_voices                     | projectId, dialogueId, voiceProfileId | dialogueId                           |
| generate_lipsync                  | projectId, dialogueId                 | lipSync (approximate unless aligned) |
| add_sound_effects                 | projectId                             | trackId                              |
| configure_background_music        | projectId                             | trackId                              |
| validate_continuity               | projectId                             | continuity                           |
| submit_render                     | projectId, profileId?                 | renderJobId                          |
| diagnose_render_failure           | jobId                                 | diagnosis                            |
| export_final_video                | projectId                             | renderJobId                          |

Recovery: re-run with `idempotencyKey`; poll until terminal; retry renders only when `errorClass` is transient.
