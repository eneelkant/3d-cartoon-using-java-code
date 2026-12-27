# Render Jobs

Jobs persist in SQLite (`data/jobs.sqlite`) and survive process restarts.

## Fields

Job ID, project/film IDs, optional scene/shot/frame range, production `profileId`, renderer `preset`, format, audio/subtitle flags, priority, status, stage, progress (0–1), current/total frames, ETA when measurable, worker ID, lease expiry, retry count, artifact IDs, error class/message, timestamps, output path + ffprobe metadata.

## Statuses

`queued` → `validating` → `preparing` → `rendering` → `encoding` → `muxing` → `verifying` → `validating_output` → `completed`

Also: `cancelling` → `cancelled`, and `failed` (with optional auto-retry for transient classes).

## Priority

`urgent` > `high` > `normal` > `low`. Only **queued** jobs can be re-prioritized.

## Idempotency

`idempotencyKey` returns the existing job instead of creating a duplicate.

## Cancellation

Sets `cancelRequested`, transitions to `cancelling`, and SIGTERMs the renderer child when running.
