# World save and recovery hardening — Android wrapper 5.101.5

## Scope

This update hardens the existing Bedrock world backup and recovery system without changing the save-key namespace or backup schema. Existing `blockmania-world-backup` version 1 files remain supported. Embedded game engine remains Bedrock 5.101.1.

## Changes

- All twelve supported world/player save flush functions are called before a backup. Missing functions or thrown errors now stop backup creation rather than silently producing a partial snapshot.
- Backup validation measures UTF-8 bytes and verifies the declared entry count against the actual entries.
- IndexedDB snapshot writes are read back and validated before old snapshots are pruned, preserving older recovery points if a new write cannot be verified.
- IndexedDB handles blocked upgrades and version changes more safely and clears a failed open promise so a later retry is possible.
- Restore verifies the last-known-good snapshot and recovery journal before replacing any current save entries.
- Startup interrupted-restore recovery reports startup errors instead of silently leaving the recovery check unobserved.
- The app requests persistent browser storage when supported and checks storage quota; near-full storage produces a warning. Granting persistence is controlled by the browser/OS and is not guaranteed.
- World save functions are flushed on `visibilitychange` to hidden and `pagehide` as best-effort lifecycle protection.

## Safety and compatibility

- No existing `blockmania_` save keys are renamed or migrated.
- Backup schema/version remains version 1.
- Manual, automatic and pre-restore safety snapshot retention limits remain 5, 3 and 3 respectively.
- Browser/desktop Blob export remains unchanged; Android Save As continues to use the native bridge added in 5.101.4.
- These protections do not replace exporting a backup to a separate location. Clearing app data, uninstalling, device failure or browser storage eviction can still remove local saves.

## Verification boundary

Static project checks and JavaScript syntax checks are required before packaging. Android build/runtime and physical-device tests require an Android SDK/Gradle toolchain and target device; they are not claimed by this source-only update.
