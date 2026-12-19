# Android SDK setup compatibility fix

The Android APK workflow now uses `android-actions/setup-android@v4` instead of `@v3`.

The failure in the prior workflow came from the older setup action attempting to install the deprecated Android SDK `tools` package. Google no longer serves that package, so `sdkmanager tools` fails with `Failed to find package 'tools'`. The current setup action installs command-line tools directly and no longer requests that obsolete package.

The workflow still installs `platforms;android-35` and `build-tools;35.0.0` explicitly.

This change fixes the SDK setup failure shown in the December 13, 2026 GitHub Actions screenshots. It does not by itself prove that later Gradle compilation or APK signing will succeed; those are subsequent workflow stages.
