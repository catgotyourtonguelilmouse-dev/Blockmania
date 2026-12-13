# Blockmania Android source reconciliation — 5.101.3

Date: 2026-12-13

## Decision

Keep the Bedrock engine already packaged at `app/src/main/assets/index.html` as the Android source baseline. Do **not** replace it with the separately saved `BLOCKMANIA_5_32_0_BEDROCK_SWAMP_MIST.html` build.

## Why this is the safe source choice

- The packaged HTML identifies itself as **Blockmania 5.101.1 — Bedrock Edition**. The Android wrapper/build is **5.101.3**; these are different version layers, not a mismatch to fix by renaming the game engine.
- The saved 5.32.0 build is a smaller, earlier feature line (about 599 KB / 352 named functions) than the packaged 5.101.1 Bedrock engine (about 892 KB / 598 named functions). It omits systems already present in the APK source, including later add-on hooks and expanded survival/world systems. Replacing the APK HTML would therefore be a gameplay regression.
- The 5.32.0 BM-032 Swamp Mist update is already present in the packaged 5.101.1 engine: its localStorage preference, biome-aware mist tint and distance, touch-device fog reduction, rain scaling, and sandstorm/cave exclusions are all present.
- The Android HTML also contains the Android-only early bootstrap, 81-chunk streaming radius, LOD halo cache, distant tree/landmark silhouettes, bounded per-frame generation/mesh budgets, and Android touch/HUD adaptations. The 5.32.0 browser HTML does not contain these Android adaptations.

## Source sync outcome

No gameplay HTML replacement was made. The existing 5.101.1 Bedrock engine is retained as the more complete source, and the 5.101.3 Android wrapper remains unchanged. The source reconciliation is recorded here so a future update does not accidentally downgrade the APK to the smaller 5.32.0 build.

## Verification boundary

Static source checks can confirm the expected code and packaging. They cannot confirm real-device rendering, frame rate, memory use, touch feel, or successful APK compilation. Those still require an Android build and device test.
