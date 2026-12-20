from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / 'app/src/main/assets/index.html').read_text(encoding='utf-8')
worker = (ROOT / 'app/src/main/assets/workers/chunk-geometry.worker.js').read_text(encoding='utf-8')
gradle = (ROOT / 'app/build.gradle.kts').read_text(encoding='utf-8')

checks = {
    'Android wrapper bumped to 5.101.22 / code 51032':
        'versionName = "5.101.22"' in gradle and 'versionCode = 51032' in gradle,
    'packaged local geometry worker exists':
        "workers/chunk-geometry.worker.js" in html and "self.onmessage" in worker,
    'worker has no network/DOM/Three.js dependency':
        'fetch(' not in worker and 'XMLHttpRequest' not in worker and 'document.' not in worker and 'THREE.' not in worker,
    'worker validates typed-array snapshots':
        "coords.length !== count * 3" in worker and "textureIndices.length !== count" in worker and
        "faceMasks.length !== count" in worker and "aoValues.length !== count * 24" in worker,
    'worker builds all four geometry attributes':
        'positions[po]' in worker and 'normals[po]' in worker and 'uvs[uo]' in worker and 'colors[po]' in worker,
    'worker returns transferable geometry buffers':
        'result.positions.buffer' in worker and 'result.normals.buffer' in worker and
        'result.uvs.buffer' in worker and 'result.colors.buffer' in worker,
    'main thread submits immutable chunk snapshots':
        'bmCreateChunkGeometrySnapshot(chunk,workerData)' in html and 'bmChunkGeometryWorker.postMessage' in html,
    'common full cubes move out of main-thread face emission':
        'if(preparedGeometry&&bmWorker3IsFullCube(type))continue;' in html,
    'special block geometry remains on main thread':
        "if(type==='arch')shapeBounds=" in html and "if(type==='fence')" in html and 'buildChunkMesh(chunk,preparedGeometry)' in html,
    'Three.js and GPU integration remain on main thread':
        'new THREE.BufferGeometry()' in html and 'new THREE.Mesh(g,blockAtlasMaterial)' in html,
    'worker geometry and special-shape arrays are merged':
        'bmMergeGeometryAttribute(preparedGeometry&&preparedGeometry.positions,positions)' in html,
    'stale chunk revisions are rejected':
        '(chunk._meshRevision||0)!==job.revision' in html and 'bmHandleChunkGeometryWorkerMessage' in html,
    'synchronous mesh fallback remains available':
        'bmRunChunkMeshBuild(chunk,null)' in html and 'bmDisableChunkGeometryWorker' in html and 'buildChunkMesh(chunk,preparedGeometry)' in html,
    'worker queue deduplicates pending chunk snapshots':
        'bmChunkGeometryQueue[i].chunkKey===chunk.key' in html,
    'diagnostics report geometry worker and queue':
        "chunkGeometryWorker:bmChunkGeometryWorker?'ready'" in html and 'queuedGeometryChunks:bmChunkGeometryQueue.length' in html,
    'full-cube classifier excludes custom geometry families':
        "type.startsWith('roof_')" in html and "type.startsWith('door_')" in html and "type.endsWith('_wall')" in html,
}
for label, ok in checks.items():
    print(('PASS' if ok else 'FAIL') + ': ' + label)
if not all(checks.values()):
    raise SystemExit(1)
print(f'PASS: {len(checks)}/{len(checks)} Worker 3 static checks')
