# Blockmania 5.101.12 — Phase 1 Stability Fixes

## Scope

This is a focused stability pass on the existing HTML game engine packaged by the Android WebView wrapper. It does not add new game systems or alter the save schema.

## Changes

### 1. First-playable startup

The loading overlay now waits for all valid detailed chunks in the player's near-field detail radius, rather than waiting for all visible LOD chunks. Distant terrain remains in the existing prioritised streaming queues and continues to build after the overlay closes. The expected near-field chunk count excludes coordinates beyond world boundaries, avoiding a permanent wait when a spawn area is legitimately adjacent to an edge. Existing recovery logic for missing near-field chunk work remains in place.

### 2. Crafting quantity validation

The quantity field is normalized to an integer from 1 through 999 when crafting is triggered and when the field changes or loses focus. Invalid and non-finite values are rejected by the crafting function. The dedicated `MAX` action remains available and still requests the maximum supported batch, subject to available ingredients and storage.

### 3. Item-drop safety

World-drop creation now validates the item, safe-integer count and finite coordinates. During pickup, the world drop is removed only after `addItem` reports that inventory insertion succeeded. A full inventory therefore cannot silently delete an item drop.

### 4. Mobile input lifecycle

The mobile input-release handler now also runs on `pagehide`, in addition to visibility changes and window blur, reducing the chance of a held joystick/run/mining input remaining active when the WebView is backgrounded or navigated away.

### 5. Existing collision guards retained

The engine's existing movement checks reject horizontal movement beyond world bounds and into chunks whose voxel data is not ready. Block placement continues to validate integer coordinates and vertical world limits. These checks were not rewritten; the Phase 1 verifier asserts they remain present.

## Verification

Run:

```bash
python3 scripts/verify_phase1_stability.py
python3 scripts/verify_project.py
python3 scripts/verify_android_update.py
python3 scripts/verify_source_sync.py
python3 scripts/verify_texture_atlas_integration.py
python3 scripts/verify_graphics_memory.py
python3 scripts/verify_touch_hud.py
python3 scripts/verify_android_lifecycle_audio.py
python3 scripts/verify_terrain_performance.py
python3 scripts/verify_release_prep.py
```

These are static source/regression checks. They do not replace an Android device test. In particular, verify the observed long world-loading case, terrain edges around the fenced area, movement at chunk/world boundaries, inventory-full pickup behaviour, invalid crafting quantities, and background/resume behaviour on the target handset.

## Build status

This deliverable is the Android source project. No APK is claimed as built or device-tested in this environment.
