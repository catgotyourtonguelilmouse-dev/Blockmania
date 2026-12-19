from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / 'app/src/main/assets/index.html').read_text(encoding='utf-8')
gradle = (ROOT / 'app/build.gradle.kts').read_text(encoding='utf-8')

checks = {
    'release version is 5.101.12 / code 51022': 'versionName = "5.101.12"' in gradle and 'versionCode = 51022' in gradle,
    'startup readiness is based on detailed near-field chunks': 'let expectedSpawnChunks=0,readySpawnChunks=0;' in html and 'const spawnReady=expectedSpawnChunks>0&&readySpawnChunks===expectedSpawnChunks;' in html,
    'near-field readiness skips out-of-world chunk coordinates': 'if(cx<0||cz<0||cx>=chunksPerAxis||cz>=chunksPerAxis)continue;' in html,
    'loading overlay can close while outer streaming tasks remain': 'if(spawnReady){' in html and 'loading.classList.remove(\'visible\')' in html,
    'near-field recovery remains available': 'if(!remaining&&!spawnReady){' in html and 'Recovering nearby terrain…' in html,
    'crafting quantity is finite integer in 1..999': 'Math.max(1,Math.min(999,Math.floor(parsed)))' in html and 'const target=Math.min(999,Math.floor(requested));' in html,
    'MAX crafting remains supported': 'quantity===Infinity?999:Number(quantity)' in html and "textContent='MAX'" in html,
    'world drops validate metadata/count/coordinates': "!ITEM_META[type]||!Number.isSafeInteger(count)||count<1||![x,y,z].every(Number.isFinite)" in html,
    'world drop is removed only after confirmed addItem success': "const pickedUp=addItem(d.type,d.count" in html and 'if(pickedUp){' in html,
    'mobile controls release on pagehide': "addEventListener('pagehide',releaseMobileInputs);" in html,
    'player collision rejects unloaded chunks and world boundary': 'return !!(ch&&!ch.lodOnly);' in html and 'nx<=1||nz<=1||nx>=WORLD_SIZE-1||nz>=WORLD_SIZE-1||!nextChunkReady(nx,nz)' in html,
    'block placement validates coordinates and world height': "if(!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(z)||typeof type!=='string'||!type.trim())return false;" in html and 'y<WORLD_BOTTOM||y>128' in html,
}
for label, ok in checks.items():
    print(('PASS' if ok else 'FAIL') + ': ' + label)
if not all(checks.values()):
    raise SystemExit(1)
print(f'PASS: {len(checks)}/{len(checks)} Phase 1 regression checks')
