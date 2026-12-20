# Worker 3 — Solid chunk geometry preparation (5.101.16)

Worker 3 moves CPU-side vertex-attribute expansion for common full-cube blocks off the main WebView thread.

## Responsibilities

- Receives immutable typed-array snapshots of block coordinates, texture indices, Worker 1 face-visibility masks, Worker 1 ambient-occlusion samples and optional painted-block tint multipliers.
- Produces transferable position, normal, atlas-UV and vertex-colour buffers.
- Uses the same face winding, triangle order, atlas padding, face tint values and AO samples as the existing main-thread path.
- Runs serially through a queue. Older results are rejected using per-chunk mesh revisions.
- Keeps water surfaces and non-cubic/special block geometry on the main thread.

## Main-thread responsibilities retained

Three.js `BufferGeometry` construction, custom block shapes, water mesh generation, scene insertion/removal and GPU buffer uploads remain on the main thread. The main thread also owns voxel maps, saves, entities, structures and player edits.

## Fallback and compatibility

If Worker support is unavailable, worker creation fails, a worker crashes, a snapshot is invalid, or a result fails validation, the chunk is built using the existing synchronous mesh path. If a chunk changes while a worker is preparing its buffers, the stale result is discarded and the latest mesh revision is queued.

## Scope and measurement

This is a targeted offload for regular full-cube block faces; custom block shapes are not yet moved. It reduces main-thread vertex attribute generation, but snapshot creation and Three.js/GPU integration still consume main-thread time. No FPS or frame-time improvement is claimed until measured on the target Android device. Use `window.BM_WORKER_DIAGNOSTICS()` to inspect worker state and queue depth.
