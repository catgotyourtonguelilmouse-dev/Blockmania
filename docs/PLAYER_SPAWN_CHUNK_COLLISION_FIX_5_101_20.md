# Blockmania 5.101.20 — Player spawn and chunk-collision safety

## Observed failure
The supplied gameplay recording shows the camera below terrain/structures with open sky visible around the world. The exact device-side saved coordinates are not present in the recording, so the precise triggering save value cannot be proven from video alone.

## Source-level cause found
The source restored a persisted player Y coordinate in `loadWorldPosition()` without checking whether the player capsule intersected solid terrain. `movePlayerStep()` could also advance vertical physics while the player's current chunk was absent or represented by distant LOD. In that state, collision queries read an incomplete voxel map and can report empty space. A stale/invalid saved position or a chunk hand-off could therefore leave the player falling or embedded below the surface.

## Fix in 5.101.20
- Pause player physics until the player's current chunk has full voxel data; distant LOD is not treated as collision-ready.
- Validate the player's capsule against the committed voxel map when entering a new detailed chunk.
- If the capsule intersects solid blocks, search nearby loaded detailed columns for a clear surface position.
- If no safe nearby position exists, request the deterministic world spawn and wait for its detailed collision chunk.
- Reset velocity and camera interpolation after a recovery, then save the recovered position.
- Preserve valid underground positions when the capsule is clear; this does not force cave exploration to the surface.

## Verification boundary
This patch is source-level. Run the project scripts and JavaScript syntax checks, then build/install and test on the target Android device. The device's existing local save is not available in this workspace, and no APK/device runtime result is claimed here.
