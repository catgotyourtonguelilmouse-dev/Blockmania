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
assert 'ActivityResultContracts.OpenDocument()' in activity and 'onShowFileChooser' in activity, 'Android system file picker is not wired.'
assert 'ActivityResultContracts.CreateDocument' in activity and 'saveTextFile' in activity, 'Android Save As bridge is missing.'
assert 'android.permission.READ_EXTERNAL_STORAGE' not in manifest and 'android.permission.WRITE_EXTERNAL_STORAGE' not in manifest, 'Broad storage permissions should not be requested.'
assert 'bmAndroidSaveTextFile' in html and 'bm-android-file-cancelled' in html, 'Android export/cancel handling missing.'
assert 'minSdk = 23' in gradle and 'versionName = "5.101.20"' in gradle and 'versionCode = 51030' in gradle
assert 'navigator.storage.persist' in html and 'navigator.storage.estimate' in html, 'Durable storage/quota safeguards missing'
assert 'Snapshot write could not be verified' in html and 'Could not verify the recovery journal' in html, 'Snapshot/journal verification missing'
assert 'visibilitychange' in html and 'pagehide' in html, 'Lifecycle save flush hooks missing'
assert 'value.entryCount!==entries.length' in html, 'Backup entry count validation missing'
assert (root / 'app/src/main/assets/workers/block-update.worker.js').exists(), 'Worker 5 block update planner is not packaged'
assert 'bmQueueBlockMeshUpdate(x,y,z)' in html and 'queuedBlockUpdates:bmPendingBlockUpdates.size' in html, 'Worker 5 is not connected to block mesh updates'
assert 'block-update-impact-planning' in html, 'Worker 5 diagnostics task missing'
scripts = re.findall(r'<script\b(?![^>]*\bsrc=)[^>]*>(.*?)</script\s*>', html, re.I | re.S)
assert len(scripts) == 7, f'Expected 7 inline scripts including the early Android bootstrap, found {len(scripts)}'
assert html.index('id="bm-android-early-bootstrap"') < html.index('CHUNK_RADIUS=window.BM_ANDROID_APP?4'), 'Android marker must run before chunk constants are initialized'
assert 'sampleWidth=CHUNK_SIZE+2' in html and 'heightAt=(x,z)=>heights[sampleIndex(x,z)]' in html, 'LOD halo synchronous fallback missing'
assert (root / 'app/src/main/assets/workers/distant-lod.worker.js').exists(), 'Worker 6 distant LOD worker is not packaged'
assert 'bmQueueLodWorkerJob(item)' in html and 'generateLodChunk(job.item.cx,job.item.cz,{positions:data.positions' in html, 'Worker 6 is not connected to distant LOD generation'
assert 'distantLodWorker:' in html and 'queuedLodChunks:bmLodWorkerQueue.length' in html, 'Worker 6 diagnostics missing'
assert 'geo.computeVertexNormals()' not in html[html.index('function generateLodChunk'):html.index('function queueChunkMesh')], 'Unneeded LOD normal computation remains'
assert 'worldStructureDescriptor(gx,gz)' in html[html.index('function generateLodChunk'):html.index('function queueChunkMesh')], 'Distant structure silhouettes missing'
print('PASS: Bedrock HTML is packaged as app assets')
print('PASS: Three.js runtime import is local (offline runtime design)')
print('PASS: Manifest requests no INTERNET permission')
print('PASS: WebViewAssetLoader and persistent web storage are configured')
print('PASS: Android minSdk 23 / app version 5.101.20')
print('PASS: six game scripts plus early Android bootstrap retained')
