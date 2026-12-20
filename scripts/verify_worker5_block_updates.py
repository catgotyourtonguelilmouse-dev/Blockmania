from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / "app/src/main/assets/index.html").read_text(encoding="utf-8")
worker = (ROOT / "app/src/main/assets/workers/block-update.worker.js").read_text(encoding="utf-8")
gradle = (ROOT / "app/build.gradle.kts").read_text(encoding="utf-8")
checks = {
    "wrapper version 5.101.20 / code 51030": 'versionName = "5.101.20"' in gradle and "versionCode = 51030" in gradle,
    "block update worker packaged": "workers/block-update.worker.js" in html and "plan-block-updates" in worker,
    "rebuildTouched delegates to batch planner": "function rebuildTouched(x,y,z){\n bmQueueBlockMeshUpdate(x,y,z);\n}" in html,
    "interior edits do not remesh all neighbouring chunks": "const affected=[chunkKey(cx,cz),chunkKey(cx-1,cz),chunkKey(cx+1,cz),chunkKey(cx,cz-1),chunkKey(cx,cz+1)]" not in html,
    "boundary checks only include axis-aligned adjacent chunks": "if (lx === 0) addChunk(affected, cx - 1, cz, worldChunks)" in worker and "if (lx === size - 1) addChunk(affected, cx + 1, cz, worldChunks)" in worker and "if (lz === 0) addChunk(affected, cx, cz - 1, worldChunks)" in worker and "if (lz === size - 1) addChunk(affected, cx, cz + 1, worldChunks)" in worker,
    "batch edits are coalesced": "const bmPendingBlockUpdates=new Map()" in html and "bmPendingBlockUpdates.set(id" in html,
    "worker results check dimension and seed": "job.context.dimension===bmCurrentBlockUpdateDimension()&&job.context.worldSeed===WORLD_SEED" in html,
    "synchronous fallback is available": "bmResolveBlockUpdatePlan(batch.updates)" in html and "bmDisableBlockUpdateWorker" in html,
    "diagnostics expose worker queue": "blockUpdateWorker:" in html and "queuedBlockUpdates:bmPendingBlockUpdates.size" in html,
    "main thread remains responsible for mesh queue": "function bmCommitBlockUpdatePlan(affected){\n for(const ck of affected)if(chunks.has(ck))queueChunkMesh(ck);\n}" in html,
}
for label, ok in checks.items():
    print(("PASS" if ok else "FAIL") + ": " + label)
if not all(checks.values()):
    raise SystemExit(1)
print(f"PASS: {len(checks)}/{len(checks)} Worker 5 integration checks")
