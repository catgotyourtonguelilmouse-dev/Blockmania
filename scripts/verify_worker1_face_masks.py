from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / 'app/src/main/assets/index.html').read_text(encoding='utf-8')
worker = (ROOT / 'app/src/main/assets/workers/chunk-face-mask.worker.js').read_text(encoding='utf-8')
gradle = (ROOT / 'app/build.gradle.kts').read_text(encoding='utf-8')

checks = {
    'Android wrapper bumped to 5.101.20 / code 51030': 'versionName = "5.101.20"' in gradle and 'versionCode = 51030' in gradle,
    'packaged local face-mask worker exists': "workers/chunk-face-mask.worker.js" in html and 'self.onmessage' in worker,
    'worker has no network dependency': 'fetch(' not in worker and 'XMLHttpRequest' not in worker,
    'worker validates transferable typed-array snapshots': 'coords.length!==count*3' in worker and 'new Uint8Array(count*24)' in worker and 'aoValues.buffer' in worker,
    'worker matches six renderer face directions': '[ 1, 0, 0], [-1, 0, 0]' in worker and '[ 0, 0, 1], [ 0, 0,-1]' in worker,
    'partial-shape faces remain visible': 'if(!(flag&2))' in worker and 'mask=63' in worker,
    'door-neighbour visibility rule is retained': 'neighbor&4' in worker,
    'worker computes all four AO corners for visible faces': 'FACE_AO_AXES' in worker and 'aoValue(sideA,sideB,corner)' in worker,
    'chunk revisions reject stale worker results': '(chunk._meshRevision||0)!==job.revision' in html,
    'synchronous mesh fallback remains available': 'bmRunChunkMeshBuild(chunk,null)' in html and 'bmChunkFaceWorkerDisabled=true' in html,
    'face masks skip redundant main-thread neighbour lookups': 'if(workerFaceMask!==null&&workerFaceMask!==undefined&&!(workerFaceMask&(1<<fi)))continue;' in html,
    'torch remains face-occluding but not AO-occluding': 'if(!(flag&1))continue;' in worker and '!(neighbor&8)' in worker,
    'worker AO replaces main-thread neighbour sampling': 'if(chunk.bmFaceAo)ao=chunk.bmFaceAo[voxelIndex*24+fi*4+i]/255;' in html,
}
for label, ok in checks.items():
    print(('PASS' if ok else 'FAIL') + ': ' + label)
if not all(checks.values()):
    raise SystemExit(1)
print(f'PASS: {len(checks)}/{len(checks)} worker-1 checks')
