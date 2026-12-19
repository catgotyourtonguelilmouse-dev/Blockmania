from pathlib import Path
import re

root = Path(__file__).resolve().parents[1]
html = (root / 'app/src/main/assets/index.html').read_text(encoding='utf-8')
gradle = (root / 'app/build.gradle.kts').read_text(encoding='utf-8')
manifest = (root / 'app/src/main/AndroidManifest.xml').read_text(encoding='utf-8')

checks = {
    'embedded engine remains Bedrock 5.101.1': '<title>BLOCKMANIA 5.101.1 — Bedrock Edition</title>' in html,
    'Android wrapper version is 5.101.11': 'versionName = "5.101.11"' in gradle,
    'Persistent storage requested': 'navigator.storage.persist' in html,
    'Storage quota monitored': 'navigator.storage.estimate' in html,
    'Snapshot read-back verification': 'Snapshot write could not be verified' in html,
    'Recovery journal read-back verification': 'Could not verify the recovery journal' in html,
    'Lifecycle flush hooks': 'visibilitychange' in html and 'pagehide' in html,
    'early Android marker runs before game engine': html.index('id="bm-android-early-bootstrap"') < html.index('CHUNK_RADIUS=window.BM_ANDROID_APP?4'),
    'Android 81-chunk streaming retained': 'CHUNK_RADIUS=window.BM_ANDROID_APP?4' in html,
    'Android LOD halo cache retained': 'const sampleWidth=CHUNK_SIZE+2' in html,
    'Android forward chunk priority retained': 'dist<=3.25' in html,
    'Android one-operation frame budgets retained': 'generationBudget=window.BM_ANDROID_APP?1' in html and 'meshBudget=window.BM_ANDROID_APP?1' in html,
    'BM-032 Swamp Mist preference retained': "blockmania_swamp_mist_v1" in html,
    'BM-032 biome-aware mist tint retained': 'new THREE.Color(0x718b7b)' in html,
    'BM-032 touch fog reduction retained': 'modeFar*(touch?.57:.62)' in html,
    'BM-032 rain scaling retained': "if(weatherMode==='rain')scene.fog.far*=.90" in html,
    'BM-032 storm and cave exclusions retained': 'if(!scene.fog||storm||cave||!enabled||!biome||biome.id!==\'swamp\')return;' in html,
    'Swamp Mist toggle hidden in Android HUD': 'body.bm-android-app #bmSwampMistToggle' in html,
    'APK remains offline by manifest design': 'android.permission.INTERNET' not in manifest,
    'SAF file picker is wired': 'ActivityResultContracts.OpenDocument()' in (root / 'app/src/main/java/com/blockmania/bedrock/MainActivity.kt').read_text() and 'onShowFileChooser' in (root / 'app/src/main/java/com/blockmania/bedrock/MainActivity.kt').read_text(),
    'SAF Save As bridge is wired': 'ActivityResultContracts.CreateDocument' in (root / 'app/src/main/java/com/blockmania/bedrock/MainActivity.kt').read_text() and 'bmAndroidSaveTextFile' in html,
    'No broad storage permission': 'READ_EXTERNAL_STORAGE' not in manifest and 'WRITE_EXTERNAL_STORAGE' not in manifest,
}
for name, passed in checks.items():
    print(('PASS' if passed else 'FAIL') + ': ' + name)
if not all(checks.values()):
    raise SystemExit(1)
print(f'PASS: {sum(checks.values())}/{len(checks)} source reconciliation checks')
