# Render Workers

## Local workers (implemented)

- Registered in-process via `ensureLocalWorker()`.
- Claim jobs through `RenderService` with a lease (`leaseExpiresAt`) and heartbeat.
- Capabilities expose max width/height, formats, and allowed profiles.
- On restart, `jobStore.recoverAbandoned()` requeues jobs stuck in non-terminal states without a live worker.

Default concurrency is **1** to avoid memory exhaustion on developer workstations. Raise with `CARTOON_MCP_MAX_CONCURRENT_RENDERS` only when the host can support it.

## Remote workers (not implemented)

Future remote workers should:

1. Register with capabilities and authenticate.
2. Heartbeat while holding a job lease.
3. Pull or receive assigned jobs without double-execution.
4. Stream frame progress and logs.
5. Return artifacts to project-scoped storage.

Until then, MCP `cartoon_render_worker_status` reports `remoteImplemented: false`. Do not label the system as distributed rendering.
