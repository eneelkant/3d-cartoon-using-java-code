# Render Artifacts

Metadata is stored in SQLite (`data/artifacts.sqlite`). Files live under the workspace `render-output/` tree.

## Kinds

`video`, `audioMix`, `frameSequence`, `preview`, `log`, `report`, `subtitle`

## Operations

- List / get via MCP (`cartoon_render_artifact_*`) or HTTP `GET /render/artifacts`
- Download by resolving `relativePath` inside the workspace sandbox
- Delete metadata when safe; do **not** silently delete source project assets or completed renders without an explicit call

## Retention

Large PNG sequences should not be kept indefinitely. Prefer job-scoped cleanup after successful mux, or set `expiresAt` on temporary artifacts. Completed MP4/WebM outputs remain until the operator deletes them.
