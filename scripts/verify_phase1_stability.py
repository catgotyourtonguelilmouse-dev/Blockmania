from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / 'app/src/main/assets/index.html').read_text(encoding='utf-8')
gradle = (ROOT / 'app/build.gradle.kts').read_text(encoding='utf-8')

checks = {
    'release version is 5.101.21 / code 51031': 'versionName = "5.101.21"' in gradle and 'versionCode = 51031' in gradle,
    'startup readiness requires only the current centre chunk': 'const centreKey=chunkKey(pcx,pcz);' in html and 'const spawnReady=!!(centreChunk&&!centreChunk.lodOnly&&centreChunk.meshReady);' in html,
    'near-field readiness skips out-of-world chunk coordinates': 'if(cx<0||cz<0||cx>=chunksPerAxis||cz>=chunksPerAxis)continue;' in html,
    'loading overlay closes while surrounding chunks stream in background': 'World ready · loading' in html and 'loading.classList.remove(\'visible\')' in html,
    'centre-chunk recovery remains available': 'if(!remaining&&!spawnReady){' in html and 'Preparing starting chunk…' in html and 'chunkGenerationQueue.unshift({cx:pcx,cz:pcz,retry:0})' in html,
    'crafting quantity is finite integer in 1..999': 'Math.max(1,Math.min(999,Math.floor(parsed)))' in html and 'const target=Math.min(999,Math.floor(requested));' in html,
    'MAX crafting remains supported': 'quantity===Infinity?999:Number(quantity)' in html and "textContent='MAX'" in html,
    'world drops validate metadata/count/coordinates': "!ITEM_META[type]||!Number.isSafeInteger(count)||count<1||![x,y,z].every(Number.isFinite)" in html,
    'world drop is removed only after confirmed addItem success': "const pickedUp=addItem(d.type,d.count" in html and 'if(pickedUp){' in html,
    'mobile controls release on pagehide': "addEventListener('pagehide',releaseMobileInputs);" in html,
    'player collision rejects unloaded chunks and world boundary': 'return !!(ch&&!ch.lodOnly);' in html and 'nx<=1||nz<=1||nx>=WORLD_SIZE-1||nz>=WORLD_SIZE-1||!nextChunkReady(nx,nz)' in html,
    'horizontal collision checks leading capsule edge': 'function bmHorizontalCollisionSamples' in html and 'bmHorizontalCollisionSamples(axis,nx,nz,player.x,player.z,step,radius)' in html,
    'every chunk touched by capsule must be ready': 'probePoints.every(([px,pz])=>nextChunkReady(px,pz))' in html,
    'horizontal collision samples full body height': 'lowerBodyProbe=player.y-1.05' in html and 'upperBodyProbe=player.y-.05' in html,
    'block placement validates coordinates and world height': "if(!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(z)||typeof type!=='string'||!type.trim())return false;" in html and 'y<WORLD_BOTTOM||y>128' in html,
}
for label, ok in checks.items():
    print(('PASS' if ok else 'FAIL') + ': ' + label)
if not all(checks.values()):
    raise SystemExit(1)
print(f'PASS: {len(checks)}/{len(checks)} Phase 1 regression checks')
