from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
html=(ROOT/'app/src/main/assets/index.html').read_text(encoding='utf-8')
worker=(ROOT/'app/src/main/assets/workers/distant-lod.worker.js').read_text(encoding='utf-8')
gradle=(ROOT/'app/build.gradle.kts').read_text(encoding='utf-8')
checks={
 'Android version bumped to 5.101.22 / 51032': 'versionName = "5.101.22"' in gradle and 'versionCode = 51032' in gradle,
 'worker 6 packaged': (ROOT/'app/src/main/assets/workers/distant-lod.worker.js').exists(),
 'worker calculates LOD terrain geometry': 'function buildLodGeometry(data)' in worker and "type:'lod-geometry'" in worker,
 'worker validates chunk coordinates': 'cx>=Math.ceil(WORLD_SIZE/size)' in worker,
 'worker applies Three.js-compatible linear colours': 'const linear=v=>' in worker,
 'worker handles initialization and LOD jobs': "data.type==='init'" in worker and "data.type==='build-lod'" in worker,
 'worker preserves custom biome overrides': 'BM_BIOME_OVERRIDES=data.biomeOverrides' in worker and 'biomeOverrides:bmBiomeOverrides||{}' in html,
 'far chunks use the background worker': 'if(bmQueueLodWorkerJob(item))continue;' in html,
 'LOD tasks are gated behind near-field work': 'hasNearGeneration||meshBuildQueue.length' in html,
 'main thread keeps Three.js/GPU integration': 'new THREE.BufferGeometry()' in html and 'new THREE.Mesh(geo,lodTerrainMaterial)' in html,
 'sync fallback remains available': 'Synchronous compatibility path if Worker 6 is unavailable' in html,
 'stale/out-of-range results are discarded': 'if(distance>CHUNK_RADIUS)' in html,
 'diagnostics report worker 6': 'distantLodWorker:' in html and 'queuedLodChunks:bmLodWorkerQueue.length' in html and 'bmLodWorkerJob?bmLodWorkerJob.chunkKey' in html,
}
for name,ok in checks.items(): print(('PASS' if ok else 'FAIL')+': '+name)
if not all(checks.values()): raise SystemExit(1)
print(f'PASS: {len(checks)}/{len(checks)} Worker 6 static checks')
