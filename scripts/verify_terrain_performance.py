from pathlib import Path

root = Path(__file__).resolve().parents[1]
html = (root / 'app/src/main/assets/index.html').read_text(encoding='utf-8')
gradle = (root / 'app/build.gradle.kts').read_text(encoding='utf-8')
update = html[html.index('function updateChunks(force=false)'):html.index('function rebuildTouched(')]
checks = {
    'Android wrapper is 5.101.10': 'versionName = "5.101.10"' in gradle and 'versionCode = 51020' in gradle,
    'LOD demotion is queued rather than generated synchronously': 'generateLodChunk(cx,cz)' not in update and 'chunkGenerationQueue.push({cx,cz,retry:0,lodDemotion:true})' in update,
    'LOD demotion deduplicates pending work': 'if(!chunkGenerationPending.has(ck))' in update,
    'queue processor still creates distant LOD chunks': 'generateLodChunk(item.cx,item.cz)' in html,
    'out-of-range queued chunks are discarded': 'chunkGenerationQueue.splice(i,1);chunkGenerationPending.delete(chunkKey(item.cx,item.cz))' in update,
    'edited chunks remain protected from LOD demotion': '!chunk.lodOnly&&!chunk.hasPlayerEdits&&distance>CHUNK_DETAIL_RADIUS' in update,
    'Android generation budget remains one chunk per frame': 'generationBudget=window.BM_ANDROID_APP?1' in html,
    'Android mesh budget remains one chunk per frame': 'meshBudget=window.BM_ANDROID_APP?1' in html,
    'cached LOD terrain halo remains enabled': 'const sampleWidth=CHUNK_SIZE+2' in html,
    'forward-priority chunk scheduling remains enabled': 'dist<=3.25' in html,
}
for name, ok in checks.items():
    print(('PASS' if ok else 'FAIL') + ': ' + name)
if not all(checks.values()):
    raise SystemExit(1)
print(f'PASS: {sum(checks.values())}/{len(checks)} terrain performance checks')
