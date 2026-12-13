# Blockmania Android release signing — 5.101.10

## Release identity

- Application ID: `com.blockmania.bedrock`
- Android wrapper: `5.101.10` (`versionCode` 51020)
- Embedded Bedrock engine: `5.101.1`
- Minimum Android: API 23
- Target Android: API 35
- Release APK: signed with the owner's private upload/release keystore.

## Create your private keystore once

Run this on a computer you control (JDK `keytool` required):

```bash
keytool -genkeypair -v \
  -keystore blockmania-release.jks \
  -alias blockmania \
  -keyalg RSA -keysize 2048 -validity 10000
```

Choose and securely store the keystore password, key password, and certificate details. Keep at least two encrypted backups of the `.jks` file in separate safe locations. **Never send the keystore or passwords in chat, commit them to Git, or put them in the source ZIP.** Losing the signing key can prevent users from installing future updates over this app. All future updates must use the same application ID and signing identity.

## Local signed release build

Set these environment variables in the build shell (do not write real passwords into source files):

- `BLOCKMANIA_KEYSTORE_PATH` — absolute path to `blockmania-release.jks`
- `BLOCKMANIA_KEYSTORE_PASSWORD` — keystore password
- `BLOCKMANIA_KEY_ALIAS` — `blockmania` (or the alias you chose)
- `BLOCKMANIA_KEY_PASSWORD` — private-key password

Then run:

```bash
gradle --no-daemon verifyReleaseSigning assembleRelease
```

The APK is written to `app/build/outputs/apk/release/app-release.apk`. Verify it with Android SDK Build Tools:

```bash
apksigner verify --verbose --print-certs app/build/outputs/apk/release/app-release.apk
```

The Gradle release task fails closed if any signing value is missing or the keystore path does not exist. Debug builds do not require the private release key.

## GitHub Actions signed release

In the repository's **Settings → Secrets and variables → Actions**, add these repository or environment secrets:

- `BLOCKMANIA_KEYSTORE_BASE64` — base64 encoding of the `.jks` file
- `BLOCKMANIA_KEYSTORE_PASSWORD`
- `BLOCKMANIA_KEY_ALIAS`
- `BLOCKMANIA_KEY_PASSWORD`

On a trusted machine, encode the file with `base64 -w 0 blockmania-release.jks` (macOS: `base64 blockmania-release.jks`), and paste the output directly into the secret value. Do not add the base64 string to the repository.

Open **Actions → Build Blockmania Bedrock APK → Run workflow**, enable `build_release`, and run it from a protected branch. The workflow writes the decoded key only under the runner's temporary directory, builds the release APK, verifies its signature with `apksigner`, and uploads the signed APK as a 30-day artifact. The workflow does not print secrets.

The normal push workflow continues to build and upload a debug APK; it never needs release secrets.

## Release checklist before distribution

- Confirm the release APK's package ID is `com.blockmania.bedrock`.
- Verify the APK signature and certificate fingerprint.
- Install over the previous signed build on a test device to confirm update compatibility.
- Test world loading, existing saves, backup/restore, Android file pickers, touch controls, pause/resume, audio, and WebGL recovery.
- Test a clean install separately. Never uninstall the only copy of an app containing worlds you have not exported.
- Record the certificate SHA-256 fingerprint in a private release record.
- Keep the keystore and recovery copies offline and access-controlled.

## Verification boundary

This source package configures release signing but contains no private key and no APK. A signed APK cannot be produced until the owner supplies their keystore and passwords to a trusted local build or GitHub Actions secrets. Device installation and update-compatibility tests remain required.
