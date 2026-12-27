# Render MCP (P005)

Extends the existing MCP server — no second server.

## Tools (14 new; total 114)

| Tool                           | Purpose                                 |
| ------------------------------ | --------------------------------------- |
| `cartoon_render_submit`        | Queue a production job                  |
| `cartoon_render_list`          | List / filter jobs                      |
| `cartoon_render_get`           | Job detail                              |
| `cartoon_render_cancel`        | Cancel                                  |
| `cartoon_render_retry`         | Retry failed/cancelled (non-validation) |
| `cartoon_render_prioritize`    | Reorder queued job                      |
| `cartoon_render_profiles`      | List profiles + host limits             |
| `cartoon_render_validate`      | Validate a profile for this host        |
| `cartoon_render_preview`       | Short high-priority preview job         |
| `cartoon_render_history`       | Terminal jobs                           |
| `cartoon_render_artifact_list` | List artifacts                          |
| `cartoon_render_artifact_get`  | Artifact detail                         |
| `cartoon_render_worker_status` | Local workers                           |
| `cartoon_render_system_status` | Queue + capacity                        |

Legacy tools (`cartoon_create_render_job`, `cartoon_render_film`, …) remain.

## Resources

`cartoon://render-jobs`, `cartoon://render-jobs/{jobId}`, `cartoon://render-profiles`, `cartoon://render-workers`, `cartoon://render-artifacts`, `cartoon://render-artifacts/{artifactId}`

## Prompts

`cartoon_prepare_film_for_rendering`, `cartoon_optimize_render`, `cartoon_diagnose_failed_render`, `cartoon_render_selected_scenes`, `cartoon_generate_production_output`

## HTTP bridge (Dashboard)

Authenticated REST under the MCP HTTP server:

- `GET /render/jobs`, `GET /render/jobs/:id`
- `POST /render/submit`, `/render/cancel`, `/render/retry`
- `GET /render/system`, `GET /render/artifacts`

Requires `Authorization: Bearer` with `cartoon:tools` scope.
