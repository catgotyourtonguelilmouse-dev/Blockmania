# Android graphics and memory optimisation — 5.101.9

## Changes
- Detects conservative mobile hardware using the browser-reported `deviceMemory` and `hardwareConcurrency` hints, with safe fallbacks.
- Requests the low-power WebGL preference on touch devices; desktop retains high-performance preference.
- Starts mobile rendering at a conservative device-tier pixel ratio.
- Centralises pixel-ratio, shadow, tone-mapping, fog and cloud-detail updates in `applyGraphicsOptions()`.
- Adaptive quality now calls the same graphics function, preventing it from accidentally re-enabling shadows under the Mobile preset.
- Caps block-atlas anisotropy at 2 on conservative devices and 4 elsewhere.
- Adds `window.BM_GRAPHICS_DIAGNOSTICS()` for local QA counters; no telemetry is sent.

## Compatibility
No world-save schema, block IDs, terrain generation, player controls or backup format changes. Embedded engine remains Bedrock 5.101.1. Android wrapper is 5.101.9 (`versionCode` 51019).

## Verification boundary
Static checks and JavaScript syntax checks are required for this package. Real GPU memory use, frame pacing, thermal behaviour, and visual quality must still be tested on target Android hardware.
