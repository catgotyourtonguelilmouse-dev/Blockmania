# Blockmania Bedrock Android — 5.101.3

Android-only terrain continuity and frame-time patch. The browser/desktop builds are not modified.

## Changes
- Set `window.BM_ANDROID_APP` in an inline bootstrap immediately after `<body>`, before game scripts compute `CHUNK_RADIUS`; the prior Activity `onPageFinished` marker arrived after the game constants had already been initialized.
- Retain the 9×9 (81 chunk) Android streaming window and existing three-chunk forward priority.
- Rebuilt LOD height sampling with a one-column halo cache: each required terrain/water sample is computed once and shared by the four neighbouring edge checks.
- Corrected LOD skirt neighbour coordinates so north/south/west/east edges sample the actual adjacent column rather than a perpendicular column.
- Removed `computeVertexNormals()` from LOD geometry because the LOD material is `MeshBasicMaterial`, which does not use normals.
- Added deterministic low-detail tree and landmark silhouettes to outer LOD chunks so trees, castles, temples, ruins, ships and other major structures do not vanish when a full chunk is demoted.
- Capped Android chunk generation and mesh building to one synchronous operation each per animation frame to reduce multi-chunk frame spikes.
- Moved Android app detection early enough for Android-only HUD cleanup selectors to apply from initial page load.

## Validation
- Project structure checks and update-specific assertions.
- Node syntax check for all inline JavaScript blocks.
- ZIP integrity check.
- This is static/source validation; actual device frame rate, terrain appearance, structure silhouette quality and memory use still require installation testing on the target phone.
