# Android touch controls and HUD — wrapper 5.101.7

## Changes

- The joystick travel radius is calculated from its actual rendered size, so the thumb movement stays aligned with the input after HUD scaling and compact-screen changes.
- Joystick input now resets on `pointerup`, `pointercancel`, and `lostpointercapture`.
- HUD edit positions are validated and clamped to the visible viewport with an 8 px margin; malformed stored coordinates cannot push controls off-screen.
- HUD positions are re-applied after resize and orientation changes.
- Touch HUD dragging handles pointer cancellation and lost capture, then persists the final layout.
- Losing app visibility or window focus releases joystick, mining and run inputs to avoid stuck movement/actions after Android app switching.
- Android Bedrock Direct Touch remains the compact default: tap to place/interact and hold to mine. Crosshair mode now reveals dedicated Mine, Place and Use buttons, rather than hiding the actions needed by split aiming.
- Short landscape layouts receive smaller, higher-positioned controls to reduce overlap with the hotbar.
- Browser/desktop editions retain their existing control presentation.

## Compatibility

- Embedded Bedrock engine remains 5.101.1.
- Android wrapper version is 5.101.7 (versionCode 51017).
- Existing `blockmania_touch_hud_v1` layout settings remain readable.
- No world-save schema changes.

## Verification boundary

Static assertions and JavaScript syntax checks pass. The Android SDK/Gradle toolchain is not available in the build environment, so no APK was compiled. Real-device testing is still required for multi-touch, gesture capture, portrait/landscape rotation, accessibility sizing and physical safe-area behaviour.
