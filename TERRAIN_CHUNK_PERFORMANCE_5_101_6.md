# Terrain and chunk performance — Android wrapper 5.101.6

## Scope

This change targets a frame-time spike during chunk-boundary movement on Android. The existing system already uses an 81-chunk visible radius, a 3×3 full-detail near field, a cached halo for low-detail terrain sampling, forward-biased queue priority, and one generation plus one mesh operation per Android animation frame. Those behaviours are retained.

## Change

Previously, `updateChunks()` synchronously called `generateLodChunk()` while demoting each distant full-detail chunk. A single player chunk transition can demote multiple chunks, so several low-detail terrain meshes could be generated in one frame outside the adaptive queue budget.

Now, `updateChunks()` unloads the old full-detail chunk and enqueues its replacement through `chunkGenerationQueue`, with the existing pending-set deduplication. `processChunkGenerationQueue()` then creates the LOD chunk under the existing one-chunk-per-frame Android budget and prioritisation. If the player moves away before processing, the existing out-of-radius queue cleanup discards the stale request. The player-edited chunk exclusion remains unchanged.

## Compatibility

- No world-save keys, backup schemas, terrain seed rules, block IDs or generation algorithms were changed.
- Player-edited chunks remain full detail and are not demoted.
- The embedded Bedrock engine remains 5.101.1; Android wrapper version is 5.101.6.
- Browser/desktop chunk budgets and Java Edition are unchanged.

## Verification boundary

Static assertions verify that LOD demotion now goes through the queued path and that the Android work budgets and prior LOD optimisations remain present. JavaScript syntax and project scripts are checked. Real frame-time, memory, chunk-transition smoothness and long-session tests still require Android-device runtime testing; no FPS improvement is claimed without that test.
