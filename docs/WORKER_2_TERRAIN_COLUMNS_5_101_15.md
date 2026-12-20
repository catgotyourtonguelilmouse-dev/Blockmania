# Blockmania 5.101.15 — Worker 2: Terrain Column Precomputation

## Purpose

The second worker increment moves deterministic per-column surface-height and biome-selection
calculations away from the WebView render thread. It precomputes a chunk's 16 × 16 surface
height and biome arrays before the main thread populates the voxel map.

## Worker responsibilities

- Compute the exact existing `surfaceHeight()` result for each column.
- Compute the exact existing `blendedBiomeChoice()` result for each column.
- Preserve the current world seed, biome definitions, biome transition rules, ocean/oasis/pond/
  river height adjustments, and special Skylands/Eclipse dimension behaviour.
- Return transferable typed arrays for heights, biome indices, and Eclipse island descriptors.

## Main-thread responsibilities retained

The worker does not mutate shared game state. The main thread remains responsible for:

- `voxelMap` and chunk state mutation.
- Tree, village, dungeon, cave, structure and entity generation.
- Applying saved player edits and placed torches.
- Fluid registration and torch visuals.
- Three.js geometry creation and GPU uploads.
- Chunk mesh scheduling and world persistence.

This boundary is intentional because `generateChunk()` is coupled to those shared objects and
side effects. Moving the entire function into a worker would require a broader engine rewrite.

## Scheduling and safety

- Detailed chunks are precomputed asynchronously.
- The worker is initialised with the current world seed and biome configuration.
- Results are accepted only when the chunk coordinates, dimension, seed and typed-array lengths
  still match the active request.
- Results for chunks outside the player's current render window are discarded.
- Worker startup, dispatch or runtime failures retain the original synchronous generator as a
  compatibility fallback.
- The starting-area loading screen includes the in-flight terrain job in its remaining-work count.
- The existing Worker 1 face/AO worker continues independently.

## Expected benefit

The main thread no longer performs the 16 × 16 repeated surface-height and blended-biome
selection calculations for each detailed chunk. Full per-voxel cave/ore classification, structure
generation and voxel-map insertion still happen on the main thread.

This is an incremental reduction, not a claim that all terrain generation is now off-thread.
Performance gains and frame-time impact require Android device profiling.

## Verification

Run:

```bash
python3 scripts/verify_worker2_terrain.py
node scripts/test_worker2_runtime.js app/src/main/assets/workers/terrain-column.worker.js scripts/worker2-test-config.json
```

Then run the project verification scripts and test the built APK on the target Android device.
