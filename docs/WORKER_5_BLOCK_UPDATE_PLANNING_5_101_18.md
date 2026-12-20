# Worker 5 — Block-update impact planning (5.101.18)

## Purpose
Reduce the block-breaking/edit hitch by avoiding unnecessary full neighbouring-chunk mesh rebuilds and coalescing multiple edits into one mesh-queue update.

## Worker responsibilities
- Accept immutable integer block-edit coordinates and world context.
- Calculate the owning chunk for each changed voxel.
- Include the adjacent X/Z chunk only when the voxel lies on that corresponding chunk boundary.
- Deduplicate affected chunk keys across a batch.
- Return a compact list of affected chunk keys.

## Main-thread responsibilities retained
- Immediate voxel-map and saved-edit mutations.
- Entity/crop/torch/fluid/container updates.
- Mesh queue ownership and revision management.
- Three.js scene changes and GPU uploads.

## Behavioural changes
- `rebuildTouched()` now queues a block-update planning request.
- Multiple edits in one JavaScript turn are coalesced.
- An interior edit schedules only its owner chunk.
- An edit at a horizontal chunk edge schedules the owner plus the adjacent chunk sharing that face.
- No diagonal chunk rebuild is requested because chunk face visibility depends on axis-aligned neighbouring voxels.
- Worker results are discarded if the active dimension or world seed changes before completion.
- Worker-unavailable, dispatch-error, or runtime-error paths use the synchronous equivalent planner.

## Scope and limitations
This worker optimises *which* chunks are rebuilt; each selected chunk still goes through the existing full-chunk mesh pipeline. Partial section-level mesh updates are not implemented in this increment. The worker's coordinate planning is lightweight, so a measurable speed gain is expected mainly for repeated edits and boundary-aware queue reduction; device profiling is required to establish actual gains. It does not directly reduce GPU rendering cost.

## Diagnostics
`window.BM_WORKER_DIAGNOSTICS()` now reports `blockUpdateWorker`, `queuedBlockUpdates`, the worker count, and the new task name.

## Test
Run:

```sh
node scripts/test_worker5_runtime.js app/src/main/assets/workers/block-update.worker.js
node scripts/test_worker5_main_runtime.js app/src/main/assets/index.html
python scripts/verify_worker5_block_updates.py
```
