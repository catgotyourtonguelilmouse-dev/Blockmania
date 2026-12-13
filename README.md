# Blockmania Bedrock for Android — 5.101.1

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
- The source game is version 5.101.1. This project does not claim that every gameplay bug has been fixed.
- Fullscreen and landscape are enabled. Android WebView/Chrome versions and GPU drivers can still affect WebGL performance.
- The first build needs internet to obtain the pinned Three.js module and resolve Gradle dependencies. The installed APK is designed to run without internet.
- No APK is included in this source package because the current build environment has no Android SDK/Gradle toolchain. Use Android Studio or the included GitHub Actions workflow to compile it.

## Version 5.101.2 Android gameplay update

This build adds an Android-only 81-chunk streaming window with a forward-prioritized three-chunk corridor, bounded retries for failed terrain/mesh work, and a visible fatal diagnostic instead of an endless spawn spinner. The Android-only HUD is simplified to health, hunger, coordinates, day count, joystick, hotbar, jump, and hold-to-run. Short screen taps interact/use or place; a hold mines; dragging looks around. The old mine/place/use/camera/pick buttons and the visible dimension portal board are hidden in the APK only. Dimension/realm switching logic remains in the game for a future access interface.

The browser/desktop presentation is unchanged. The APK continues to load Three.js from the bundled local `three.module.js`, so gameplay does not require internet after installation.

Run both `python3 scripts/verify_project.py` and `python3 scripts/verify_android_update.py` before building. Then use the existing GitHub Actions workflow to create the debug APK.
