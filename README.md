# Blockmania Bedrock for Android — 5.101.22

This project wraps the **Bedrock 5.101.1** HTML build in a native Android WebView app. It is configured for landscape, immersive full-screen play, persistent WebView storage, and offline runtime after Three.js is bundled.

## Offline design

- The Bedrock HTML is packaged at `app/src/main/assets/index.html`.
- The game imports `./three.module.js` locally; it no longer downloads Three.js when the app starts.
- `WebViewAssetLoader` serves packaged files from `https://appassets.androidplatform.net/assets/`.
- The manifest intentionally has **no INTERNET permission**. The game itself therefore cannot silently fall back to online assets at runtime.
- `localStorage` and IndexedDB use the app-assets origin and persist in the app's WebView data directory.

## Build the APK

The Android SDK (API 35), JDK 17, and Gradle 8.9 are required.

1. Run `scripts/prepare-assets.sh` once. This downloads the pinned Three.js 0.160.0 module into the app assets. This is a build-time download; the installed game does not need internet.
2. Open this folder in Android Studio and sync Gradle, or run `gradle assembleDebug` from this folder.
3. The debug APK is produced at `app/build/outputs/apk/debug/app-debug.apk`.

### Cloud build from GitHub

Push this project to a GitHub repository, then open **Actions → Build Blockmania Bedrock APK → Run workflow**. The workflow downloads the pinned Three.js module during the build, compiles the APK on an Android SDK runner, and uploads the APK as a downloadable workflow artifact.

## Install

Transfer `app-debug.apk` to the Android phone, allow installation from that source if Android asks, and install. The package ID is `com.blockmania.bedrock`.

## Notes and limitations

- This is a WebView wrapper, not a rewrite of the game engine into native Kotlin.
- The packaged game engine is Bedrock 5.101.1; the Android wrapper is version 5.101.3. The source was reconciled against the separately saved 5.32.0 Swamp Mist build. The 5.101.1 engine is retained because it is the more complete feature line and already contains the BM-032 Swamp Mist implementation. See `docs/SOURCE_SYNC_AUDIT_5_101_3.md`. This project does not claim that every gameplay bug has been fixed.
- Fullscreen and landscape are enabled. Android WebView/Chrome versions and GPU drivers can still affect WebGL performance.
- The first build needs internet to obtain the pinned Three.js module and resolve Gradle dependencies. The installed APK is designed to run without internet.
- No APK is included in this source package because the current build environment has no Android SDK/Gradle toolchain. Use Android Studio or the included GitHub Actions workflow to compile it.

## Version 5.101.3 Android gameplay update

This build adds an Android-only 81-chunk streaming window with a forward-prioritized three-chunk corridor, bounded retries for failed terrain/mesh work, and a visible fatal diagnostic instead of an endless spawn spinner. The Android-only HUD is simplified to health, hunger, coordinates, day count, joystick, hotbar, jump, and hold-to-run. Short screen taps interact/use or place; a hold mines; dragging looks around. The old mine/place/use/camera/pick buttons and the visible dimension portal board are hidden in the APK only. Dimension/realm switching logic remains in the game for a future access interface.

The browser/desktop presentation is unchanged. The APK continues to load Three.js from the bundled local `three.module.js`, so gameplay does not require internet after installation.

Run `python3 scripts/verify_project.py`, `python3 scripts/verify_android_update.py`, `python3 scripts/verify_source_sync.py`, and `python3 scripts/verify_texture_atlas_integration.py` before building. Then use the existing GitHub Actions workflow to create the debug APK.


## Android file import and export — app 5.101.4

The Android wrapper now uses the system Storage Access Framework for game file operations. JSON world backups, local snapshot exports, and add-on package exports open the Android Save As picker. JSON backup imports, add-on imports, and Bedrock `.mcstructure` imports use the Android document picker through WebView's file chooser callback. No broad storage permission is requested, and files remain in locations chosen by the player.

World restore still validates the backup and asks for confirmation before replacing save entries; it creates a local safety snapshot first and rolls back if verification fails. Android Save As currently targets JSON exports. Browser/desktop downloads remain unchanged.

Android wrapper version: 5.101.21 (versionCode 51031). Embedded game engine version remains 5.101.1. The wrapper now packages six lazy-started background workers for chunk visibility/AO, terrain columns, solid-block geometry, vegetation placement, block-update planning, and distant LOD geometry preparation. Distant LOD work is scheduled only when nearby generation and mesh queues are quiet; Three.js scene mutation and GPU uploads remain on the main thread. This release integrates the manual v69 block texture pack into the runtime atlas: 192 block IDs now have top, side and bottom tiles; one side tile is reused for all four vertical faces. The 19 additional manual variants (including biome-specific grass, leaves, planks and logs) are registered in the block library. The 22 intentionally empty pack folders are left untouched. Static checks do not replace testing on a physical Android device; verify picker cancellation, JSON restore, add-on import/export, `.mcstructure` import, and Save As destination writing on-device.

Detailed implementation and verification boundary: `docs/ANDROID_FILE_IMPORT_EXPORT_5_101_4.md`.

## Manual texture atlas integration — 5.101.11

The v69 manual texture pack is embedded into the Bedrock game atlas. 192 block IDs use supplied top, side and bottom images; the same side image is assigned to all four vertical faces. Seven biome-specific grass variants, dedicated biome foliage/plank variants, and Silverbirch/Mycoria log IDs are registered. The atlas now uses a 64-column layout (2048 × 1856 px for 609 registered block types) to keep the six-face atlas under a 2048-pixel maximum texture dimension. All 172 populated source texture groups are mapped or verified byte-identical duplicates; 22 intentionally empty texture folders remain untouched. See `docs/TEXTURE_ATLAS_INTEGRATION_5_101_11.md` and the per-file manifest JSON.


## World save and recovery — 5.101.5

World backup and recovery now verifies save flushes, IndexedDB snapshot read-back, recovery journal writes, UTF-8 backup size, and backup entry counts. It requests persistent browser storage where supported, monitors quota, and performs best-effort save flushes when the app is backgrounded or paged away. See `docs/WORLD_SAVE_RECOVERY_5_101_5.md`. The embedded Bedrock engine remains 5.101.1.


## Terrain and chunk streaming — 5.101.6

Distant full-detail chunks are now demoted to low-detail terrain through the existing prioritised chunk-generation queue instead of building their LOD meshes synchronously during player movement. This prevents a single chunk-boundary update from triggering a burst of expensive terrain mesh work. Android retains its conservative one-generation/one-mesh work budget per rendered frame; nearby detailed chunks remain prioritised and player-edited chunks are not demoted. See `docs/TERRAIN_CHUNK_PERFORMANCE_5_101_6.md`. The embedded Bedrock engine remains 5.101.1.


## Android touch controls and HUD — 5.101.7

Touch controls now use the joystick's actual rendered dimensions, recover cleanly from pointer cancellation or app focus loss, and keep user-positioned HUD elements within the visible screen after rotation/resizing. Android Bedrock Crosshair mode exposes explicit Mine, Place and Use buttons; Direct Touch remains the compact default. Short landscape layouts receive a tighter control arrangement. See `docs/ANDROID_TOUCH_HUD_5_101_7.md`. The embedded Bedrock engine remains 5.101.1.


## Android lifecycle and audio — 5.101.8 (previous wrapper)

The Android wrapper now explicitly notifies the game when its Activity pauses or resumes. Backgrounding flushes supported world/player state, releases held movement inputs, resets simulation timing and suspends active audio contexts. Returning to the game resets frame/physics clocks, resumes audio only when its corresponding setting is enabled, and refreshes nearby chunk scheduling. The WebView renderer crash callback reloads the local bundled game document; normal world recovery relies on the existing verified local snapshot/journal system. The wrapper clears the keep-screen-on flag while paused and restores immersive mode on resume.


## Graphics and memory optimisation — 5.101.9

The Android renderer now uses a conservative GPU profile on touch devices reporting limited memory or CPU threads, requests a low-power graphics preference on phones, and applies one consistent adaptive-quality path. Adaptive quality no longer overrides the Mobile preset's shadow restrictions. Pixel-ratio caps, shadow policy, fog and cloud detail are recomputed together whenever the graphics quality changes. Block atlas anisotropy is capped more tightly on conservative devices. `window.BM_GRAPHICS_DIAGNOSTICS()` exposes local renderer counters (pixel ratio, shadows, geometries, textures, draw calls and triangles) for QA; it does not transmit telemetry.

The embedded Bedrock engine remains 5.101.1. Android wrapper version is 5.101.9 (`versionCode` 51019).


## APK signing and release preparation — 5.101.11

The Android project now has a dedicated release signing configuration. Release builds require the owner's private keystore through `BLOCKMANIA_KEYSTORE_PATH`, `BLOCKMANIA_KEYSTORE_PASSWORD`, `BLOCKMANIA_KEY_ALIAS`, and `BLOCKMANIA_KEY_PASSWORD`; the build fails closed if any value is missing. No keystore or password is included in this repository or ZIP. Debug builds remain available without release credentials.

GitHub Actions continues to build a debug APK on pushes. A manually dispatched workflow can additionally build a signed release APK when `build_release` is enabled and the four `BLOCKMANIA_*` signing secrets are configured. The workflow verifies the APK signature and removes the temporary keystore from the runner. See `docs/RELEASE_SIGNING_5_101_10.md` before creating or configuring your permanent signing key.

At the 5.101.12 release, the package ID was `com.blockmania.bedrock` with wrapper `versionCode` 51022. The embedded Bedrock engine remains 5.101.1. This historical source-only preparation did not include a compiled APK or signing key.


## Phase 1 stability fixes — 5.101.12

This stability pass reduces first-playable startup delay by dismissing the loading overlay once every valid near-field detailed chunk is generated and meshed; surrounding chunks continue streaming. The spawn-area readiness calculation accounts for world-edge areas that legitimately contain fewer chunks. Crafting quantity input is normalized to a safe integer from 1 to 999, while the MAX action remains available. World-drop creation validates item counts and coordinates, and a drop is removed only after `addItem` confirms the inventory mutation succeeded. Mobile movement inputs are also released on `pagehide`. Existing world-coordinate, chunk-readiness and collision guards are retained.

Static regression checks cover these changes. A physical Android/WebView run is still required to measure startup time, inspect terrain seams and verify interactions under real device load. This source package does not contain a newly compiled APK. See `docs/PHASE_1_STABILITY_FIXES_5_101_12.md`.


## Progressive world entry — 5.101.13

The initial loading overlay now waits only for the player's current centre chunk to be generated and meshed. Once that chunk is ready, gameplay is shown and the surrounding 3×3 area plus the wider visible region continue loading through the existing priority queues in the background. The loading detail reports nearby progress while the overlay is visible and reports background streaming after entry. This reduces the initial playable gate without claiming that all surrounding terrain is ready. Static checks do not replace on-device testing.


## Worker 1 — Chunk face visibility and ambient occlusion (5.101.14)

The Android/WebView project now packages `app/src/main/assets/workers/chunk-face-mask.worker.js`.
This first dedicated worker prepares per-voxel six-face visibility masks and four-corner ambient
occlusion values from an immutable chunk snapshot. It runs off the rendering thread and returns
compact typed arrays. Three.js vertex-attribute assembly, geometry creation and GPU uploads remain
on the main thread. The worker preserves the existing full-cube, partial-shape, door and torch
rendering rules and includes a one-voxel halo from already-generated neighbouring chunks.

The worker is created lazily and falls back to the original synchronous mesh path if Web Workers
are unavailable or initialization/dispatch fails. Per-chunk mesh revisions reject stale results
when the world changes during a job. `window.BM_WORKER_DIAGNOSTICS()` exposes local worker state
for device QA. This is the first incremental worker, not a six-worker pool or a claim that all mesh
generation has moved off the main thread. Android device profiling is still required to measure
its benefit. The runtime worker test can be run with
`node scripts/test_worker1_runtime.js app/src/main/assets/workers/chunk-face-mask.worker.js`.


## Android wrapper 5.101.15 — Worker 2 terrain-column precomputation

Adds a packaged `terrain-column.worker.js` that calculates deterministic per-column surface heights,
biome selections and special-dimension island descriptors off the WebView render thread. The main
thread still owns voxel-map mutations, structures, entities, saved edits, Three.js geometry and GPU
uploads. Worker startup/runtime failures fall back to the original synchronous generator.

Worker 1 (chunk face visibility and ambient-occlusion preparation) remains enabled independently.
The new increment reduces repeated terrain-height/biome work but does not yet move full cave/ore
classification or structure generation off-thread. Device performance gains have not yet been
measured; compile and test the APK on Android before treating this as a verified performance fix.


## Worker 3 — solid chunk geometry preparation (5.101.17)

A third packaged Web Worker now builds transferable position, normal, atlas-UV, and vertex-colour buffers for common full-cube blocks using immutable voxel snapshots and Worker 1 visibility/AO results. Three.js geometry creation, special block shapes, water surfaces, scene changes, and GPU uploads remain on the main thread. Chunk revision checks reject stale results. The worker is serialised through a priority-preserving queue and falls back to the original synchronous mesh path if it is unavailable or errors. This is an incremental CPU offload, not a promise of measured FPS improvement; physical Android profiling is still required.


For Worker 3 verification, also run `python3 scripts/verify_worker3_geometry.py` and `node scripts/test_worker3_runtime.js app/src/main/assets/workers/chunk-geometry.worker.js
node scripts/test_worker4_runtime.js app/src/main/assets/workers/biome-vegetation.worker.js
node scripts/test_worker5_runtime.js app/src/main/assets/workers/block-update.worker.js
node scripts/test_worker5_main_runtime.js app/src/main/assets/index.html`. The Worker 1 and Worker 2 regression scripts remain part of the release check set.


## Worker 4 — Biome vegetation placement (5.101.17)

A packaged vegetation worker expands immutable tree descriptors into trunk and canopy voxel placements. Biome selection, world-state mutation, structures, entities, and GPU work remain on the main thread. Results are checked against the current world seed and dimension; worker failures fall back to the original deterministic tree-generation path. See `docs/WORKER_4_BIOME_VEGETATION_5_101_17.md`.

## Worker 5 — Block-update impact planning (5.101.20)

A packaged block-update worker batches edit coordinates and returns the exact chunk meshes affected by each edit. Interior block changes remesh only their owning chunk; neighbouring chunk meshes are scheduled only when the changed voxel touches an X/Z chunk boundary. Multiple edits in the same JavaScript turn are coalesced so each affected chunk is queued once. The main thread remains the sole owner of voxel state and mesh/GPU updates. Stale world-dimension/seed results are discarded, and a synchronous fallback preserves operation where workers are unavailable. This reduces unnecessary full neighbouring-chunk rebuilds; it does not yet implement partial section remeshing. Physical Android profiling is required before claiming a measured frame-time improvement.


## Player/block collision fix (5.101.21)

Horizontal movement now tests the leading edge of the player capsule, samples the full body height, and waits for detailed collision data in every chunk touched by the capsule. This addresses camera/player penetration into solid block faces visible in the latest gameplay recording. See `docs/PLAYER_BLOCK_COLLISION_FIX_5_101_21.md`.

## Slotbar texture integration — 5.101.22

- The slotbar, inventory, backpack, and equipment surfaces reuse all 192 block IDs from the embedded manual texture atlas.
- Six terrain types (Plains, Duskwild, Goldenbark, Blossomveil and Emberleaf grass, plus universal Dirt) use the supplied 32×32 pixel-grid pack as their higher-resolution source.
- Non-block items such as tools and food retain the existing SVG renderer when no block texture exists.
- The approved brighter Blockmania Bedrock artwork replaces the prior launcher drawable.
