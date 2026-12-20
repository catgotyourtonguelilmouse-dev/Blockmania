# Worker 4 — Biome vegetation placement (5.101.17)

Worker 4 expands deterministic tree descriptors into trunk and canopy voxel placements.

## Responsibilities
- Receives immutable tree descriptors selected from the current world biome rules.
- Computes trunk voxel placements and leaf-canopy offsets using the same seeded variation rules as the original `treeLeafAt` implementation.
- Returns placement records to the main thread for insertion into the chunk's voxel map.
- Uses a single in-flight job and rejects results when the world seed, dimension, or player relevance changes.

## Main-thread responsibilities retained
- Biome selection, water checks, tree candidate discovery and surface-height lookup.
- Voxel-map mutation, chunk ownership, structures, villages, entities, saved edits, decorations and all Three.js/GPU work.
- Structures remain on the existing deterministic main-thread generators; this worker specifically offloads tree trunk/canopy expansion and is the first safe slice of biome/structure work.

## Fallback and compatibility
- If Worker support is missing, dispatch fails, a worker errors, or a result is stale/invalid, the original synchronous tree-generation loop remains available.
- Worker results are filtered through the existing `addGenerated` bounds and duplicate checks.
- World seed and dimension are checked before commit.

## Diagnostics and scope
`window.BM_WORKER_DIAGNOSTICS()` now reports `biomeVegetationWorker` and includes it in `workerCount`.
This worker reduces main-thread canopy expansion but does not move all biome selection or structure generation off-thread. No FPS improvement is claimed until measured on the target Android device.
