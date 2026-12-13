# Android lifecycle and audio — wrapper 5.101.8

## Changes
- Native Activity `onPause` notifies the game before pausing the WebView, and clears `FLAG_KEEP_SCREEN_ON`.
- Native Activity `onResume` resumes the WebView, notifies the game, restores the keep-screen-on flag and immersive navigation mode.
- The game lifecycle bridge releases held touch/movement input, resets physics timing and flushes supported world/player state when backgrounded.
- Jukebox, biome ambience and encounter music AudioContexts are suspended while backgrounded; they resume on return without ignoring the user's audio settings.
- Visibility handlers do not resume ambience or encounter music while the native host remains paused.
- If the WebView renderer exits, the wrapper reloads the bundled local game document. Existing local save snapshots and recovery journal remain the data recovery mechanism.

## Verification boundary
Static source assertions and JavaScript syntax checks are performed. This environment does not include Android SDK/Gradle and cannot compile the APK or test actual audio focus, notification shade transitions, incoming calls, renderer process termination or device-specific lifecycle behaviour. Those require physical Android testing.
