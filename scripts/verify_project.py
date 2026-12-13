from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
html = (root / 'app/src/main/assets/index.html').read_text(encoding='utf-8')
manifest = (root / 'app/src/main/AndroidManifest.xml').read_text(encoding='utf-8')
activity = (root / 'app/src/main/java/com/blockmania/bedrock/MainActivity.kt').read_text(encoding='utf-8')
gradle = (root / 'app/build.gradle.kts').read_text(encoding='utf-8')

assert "import('./three.module.js')" in html, 'Game must import the bundled Three.js module.'
assert 'cdn.jsdelivr.net/npm/three' not in html and 'unpkg.com/three' not in html, 'Runtime CDN dependency remains.'
assert 'android.permission.INTERNET' not in manifest, 'Offline APK should not request internet permission.'
assert 'WebViewAssetLoader' in activity and 'appassets.androidplatform.net/assets/index.html' in activity
assert 'domStorageEnabled = true' in activity, 'localStorage/IndexedDB origin storage must be enabled.'
assert 'minSdk = 23' in gradle and 'versionName = "5.101.2"' in gradle
scripts = re.findall(r'<script\b(?![^>]*\bsrc=)[^>]*>(.*?)</script\s*>', html, re.I | re.S)
assert len(scripts) == 6, f'Expected 6 inline game scripts, found {len(scripts)}'
print('PASS: Bedrock HTML is packaged as app assets')
print('PASS: Three.js runtime import is local (offline runtime design)')
print('PASS: Manifest requests no INTERNET permission')
print('PASS: WebViewAssetLoader and persistent web storage are configured')
print('PASS: Android minSdk 23 / app version 5.101.2')
print('PASS: six inline game scripts retained')
