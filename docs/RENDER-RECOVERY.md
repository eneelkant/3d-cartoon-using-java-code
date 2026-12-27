# Render Recovery

## Restart recovery

On first `RenderService` use after boot:

1. Requeue abandoned non-terminal jobs (`recoverAbandoned`).
2. Clear stale worker leases.
3. Resume the queue pump.

Jobs are never left permanently stuck in `rendering` after a crash.

## Error classes

| Class                                       | Retryable?                          |
| ------------------------------------------- | ----------------------------------- |
| `transient`, `timeout`, `browser`, `ffmpeg` | Yes (bounded by `maxRetries`)       |
| `validation`, `asset`, `cancelled`          | No                                  |
| `resource`                                  | No (operator must free memory/disk) |
| `unknown`                                   | Manual retry only                   |

## Resume vs full restart

- **Resumable stages** (when frame PNGs are intact): `encoding`, `muxing`, `verifying`, `validating_output`.
- **Full restart required**: `validating`, `preparing`, `rendering` (timeline/browser continuity).

Current local worker always restarts capture after a crash; frame-resume is safe only when the frame sequence is complete and deterministic. Documented for future incremental re-render (P006+).

## Artifacts

Completed outputs are not overwritten by retries of the same job id without an explicit new job. Temporary frame directories live under `render-output/jobs/{jobId}/`.
