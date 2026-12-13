# Blockmania Bedrock Android — 5.101.2

Android-only gameplay update built on the 5.101.1 Bedrock source.

## Changes
- Android app loads a 9x9 streaming window (81 chunks): 25 near-field full-detail chunks are not forced; the existing near-detail radius remains 1 (9 full voxel chunks), with outer chunks generated as lightweight LOD terrain.
- Queue prioritizes a three-chunk forward corridor based on movement velocity, falling back to camera direction while stationary.
- Failed chunk generation and mesh builds retry up to three times; a drained queue with missing spawn chunks is re-queued instead of leaving the loading overlay permanently stuck.
- Android-only HUD: health upper-left, hunger upper-right, coordinates below health, day badge, centered hotbar, left-bottom joystick, right-bottom jump and hold-to-run.
- Android-only touch actions: short tap attempts use/interact then place; hold mines; drag controls camera. Legacy mine/place/use/camera/pick buttons and portal board are hidden only in the APK. Portal/realm logic remains in the page for future access UI.
- Browser/desktop layouts are unchanged by the app-only CSS and app detection.

## Verification
- Static HTML script extraction and Node syntax checks are required before release.
- Regression assertions cover Android-only selectors, 81 chunk target, retry code, gesture action, run control, and preserved portal dimension functions.
- Real Android performance and gameplay still require installation testing on device. 81 queued chunks are a streaming target, not a promise that all 81 are full-detail voxel meshes simultaneously.
