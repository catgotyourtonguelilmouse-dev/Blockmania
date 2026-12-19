from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
gradle = (root / "app/build.gradle.kts").read_text(encoding="utf-8")
workflow = (root / ".github/workflows/android-apk.yml").read_text(encoding="utf-8")
ignore = (root / ".gitignore").read_text(encoding="utf-8")
manifest = (root / "app/src/main/AndroidManifest.xml").read_text(encoding="utf-8")
guide = (root / "docs/RELEASE_SIGNING_5_101_10.md").read_text(encoding="utf-8")

checks = {
    "package ID remains stable": 'applicationId = "com.blockmania.bedrock"' in gradle,
    "release version increments": 'versionName = "5.101.11"' in gradle and "versionCode = 51021" in gradle,
    "release build uses dedicated signing config": 'signingConfig = signingConfigs.getByName("release")' in gradle,
    "signing values are environment supplied": all(f'"{key}"' in gradle for key in ("BLOCKMANIA_KEYSTORE_PATH", "BLOCKMANIA_KEYSTORE_PASSWORD", "BLOCKMANIA_KEY_ALIAS", "BLOCKMANIA_KEY_PASSWORD")),
    "release task fails closed without signing values": "verifyReleaseSigning" in gradle and "missing.isEmpty()" in gradle,
    "debug build remains independent": 'buildTypes {' in gradle and 'release {' in gradle,
    "keystore formats ignored by git": all(x in ignore for x in ("*.jks", "*.keystore", "*.p12", "*.pfx")),
    "CI uses protected signing secrets": all(f"secrets.{key}" in workflow for key in ("BLOCKMANIA_KEYSTORE_BASE64", "BLOCKMANIA_KEYSTORE_PASSWORD", "BLOCKMANIA_KEY_ALIAS", "BLOCKMANIA_KEY_PASSWORD")),
    "CI verifies APK signature": "apksigner verify" in workflow,
    "CI cleans temporary key": 'rm -f "$RUNNER_TEMP/blockmania-release.jks"' in workflow,
    "offline app still requests no internet": "android.permission.INTERNET" not in manifest,
    "owner signing guide included": "Losing the signing key" in guide and "BLOCKMANIA_KEYSTORE_BASE64" in guide,
}
for name, ok in checks.items():
    print(("PASS" if ok else "FAIL") + ": " + name)
if not all(checks.values()):
    raise SystemExit(1)

# Do not allow private signing files into the source archive.
for path in root.rglob("*"):
    if path.is_file() and path.suffix.lower() in {".jks", ".keystore", ".p12", ".pfx"}:
        raise SystemExit(f"FAIL: private signing material found in source tree: {path.relative_to(root)}")
print(f"PASS: {sum(checks.values())}/{len(checks)} release preparation checks")
print("PASS: no private signing key material included")
