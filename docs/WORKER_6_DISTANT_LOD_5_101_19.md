# Worker 6 — Distant LOD geometry preparation (5.101.19)

Worker 6 prepares low-detail terrain surface geometry for distant chunks in a dedicated Web Worker. It uses the same deterministic terrain/biome/water functions as Worker 2 and respects saved biome overrides passed in the initialization config.

## Responsibilities
- Calculate height and natural-water samples over a one-column halo.
- Generate low-detail top surfaces and side skirts as transferable position/colour arrays.
- Include dynamic fluid-column overrides in the sample snapshot.
- Keep distant LOD work at low priority: it is dispatched only when nearby generation and mesh queues are quiet.

## Main-thread responsibilities retained
- Three.js BufferGeometry creation, scene insertion and GPU upload.
- Tree silhouettes and structure proxies.
- World state, entities, block edits and fluid simulation.

## Correctness and fallback
- World seed, dimension, chunk size and returned buffer lengths are validated.
- If Worker support is absent or the worker fails, the previous synchronous `generateLodChunk` path remains available.
- A returned LOD job is discarded if the player has moved close enough that the chunk now needs full detail.
- Worker queue is drained only when high-priority terrain/mesh work is quiet.

## Diagnostics
`window.BM_WORKER_DIAGNOSTICS()` now reports `distantLodWorker`, `queuedLodChunks`, and includes Worker 6 in `workerCount`.

No FPS claim is made until the APK is built and measured on the target Android device.
