# Blockmania 5.101.14 — Worker 1: Chunk Face Visibility

## Purpose

The first incremental worker is dedicated to chunk face-visibility preparation. It moves the
voxel-neighbour occupancy scan used by block face culling off the main WebView thread.

## Data flow

1. The main thread takes an immutable snapshot of the chunk's voxel coordinates and type flags.
2. It includes occupied neighbours just outside the chunk's horizontal boundaries so seams match
   the existing renderer.
3. `workers/chunk-face-mask.worker.js` builds an occupancy map and returns one six-bit face mask and 24 compact AO values
   for each voxel in the same order as `chunk.voxelKeys`.
4. The worker also calculates the four corner ambient-occlusion values for each visible face.
5. The main thread uses the masks and AO values while it creates Three.js attributes and uploads
   geometry.

## Preserved behaviour

- Face order matches the renderer: +X, -X, +Y, -Y, +Z, -Z.
- Existing partial-shape and door rules are preserved.
- Door neighbours do not hide neighbouring faces.
- Torch voxels remain excluded from chunk mesh geometry.
- World edits made while a worker job is in flight invalidate that result through a per-chunk
  mesh revision; stale results are discarded and queued again.

## Safety and fallback

The worker is loaded as a packaged WebView asset, not from the network. If Web Workers are not
available, worker creation fails, a job cannot be dispatched, or a worker reports an error, the
chunk uses the pre-existing synchronous mesh builder. No worker result mutates world state.

## Limitations

This worker does not yet move full geometry attribute generation, GPU uploads, terrain generation,
or entity simulation off the main thread. Those are candidates for later worker increments after
profiling. The expected benefit must be measured on the target Android device; no FPS improvement
is claimed before device testing.
