# Work 8 — APK signing and release preparation

**Android wrapper:** 5.101.10 (`versionCode` 51020)
**Application ID:** `com.blockmania.bedrock` (unchanged)
**Embedded engine:** Bedrock 5.101.1 (unchanged)

## Implemented

- Added a dedicated Gradle release signing configuration populated only from environment variables.
- Added a fail-closed release signing validation task; debug builds do not require the release keystore.
- Updated GitHub Actions to build debug APKs by default and optionally build a signed release APK on manual dispatch.
- CI decodes the private keystore into the runner temporary directory, verifies the signed APK with `apksigner`, uploads the artifact, and removes the temporary keystore.
- Added `.gitignore` protection for keystores, certificates, local Gradle properties and build outputs.
- Added owner instructions for one-time keystore creation, GitHub Secrets, signature verification and update-key preservation.
- Updated active source checks and wrapper version metadata.

## Static verification

`verify_release_prep.py` checks the package ID, version increment, signing configuration, required secret names, fail-closed guard, CI signature verification, temporary key cleanup, offline manifest and absence of private key files.

## Not performed

No keystore was generated or supplied. No APK was compiled or signed because this environment has no Android SDK or Gradle installation and the owner must retain control of the signing key. Device install/upgrade testing and certificate fingerprint recording remain release gates.
