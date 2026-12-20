# Blockmania 5.101.21 — Player/block collision fix

## What the current gameplay recording shows

The terrain remains broadly continuous in the supplied recording. The player camera visibly enters close solid geometry, including dirt at the beginning and tree trunk/leaf geometry later. The recording does not establish a general chunk-mesh disappearance or a missing-world LOD fault.

## Cause found in the source

The horizontal movement collision code sampled the player's centre line (`nx` / `nz`) and two side points. It did not sample the leading surface of the player's collision radius. This allowed the player/camera to penetrate a solid block by approximately the capsule radius before collision stopped movement. The collision check also required only the player's centre chunk to be detailed, not every chunk touched by the capsule edge. These two gaps can produce clipping at block faces and at chunk boundaries.

## Changes

- Added a five-point leading-arc sampler around the horizontal collision capsule.
- Sampled five vertical levels through the player's body instead of only feet, one torso point and head.
- Required detailed collision data for every chunk touched by the leading collision arc.
- Kept the one-block auto-jump behaviour, but made its probe target the forward capsule edge.
- Preserved the existing saved-position validation from 5.101.20.

## Validation

- Geometry unit test covers forward/backward movement along both axes and confirms samples stay within the collision radius.
- Static checks cover leading-edge use, chunk readiness, vertical body coverage and auto-jump.
- The package is source-validated only. Android APK compilation and on-device gameplay testing are not claimed here.
