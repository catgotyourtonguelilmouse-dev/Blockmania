from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT / "app/src/main/assets/index.html").read_text(encoding="utf-8")
worker = (ROOT / "app/src/main/assets/workers/terrain-column.worker.js").read_text(encoding="utf-8")
gradle = (ROOT / "app/build.gradle.kts").read_text(encoding="utf-8")

def function_source(source, name):
    match = re.search(r"function\s+" + re.escape(name) + r"\s*\([^)]*\)\s*\{", source)
    if not match:
        return None
    start = match.start()
    brace = source.find("{", match.start())
    depth = 0
    quote = None
    escaped = False
    line_comment = False
    block_comment = False
    i = brace
    while i < len(source):
        ch = source[i]
        nxt = source[i + 1] if i + 1 < len(source) else ""
        if line_comment:
            if ch == "\n":
                line_comment = False
        elif block_comment:
            if ch == "*" and nxt == "/":
                block_comment = False
                i += 1
        elif quote:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == quote:
                quote = None
        else:
            if ch in ("'", '"', "`"):
                quote = ch
            elif ch == "/" and nxt == "/":
                line_comment = True
                i += 1
            elif ch == "/" and nxt == "*":
                block_comment = True
                i += 1
            elif ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    return source[start:i + 1]
        i += 1
    return None

helper_names = [
    "seeded", "smoothstep01", "skyIslandAt", "eclipseIslandAt", "oceanAt",
    "macroBiomeAt", "microBiomeAt", "biomeAt", "biomeBlendAt",
    "blendedBiomeChoice", "mountainHeightAt", "rawBiomeHeight",
    "naturalSurfaceHeight", "oasisAt", "pondAt", "riverAt", "surfaceHeight"
]

checks = {
    "Android wrapper version 5.101.19 / code 51029": 'versionName = "5.101.19"' in gradle and "versionCode = 51029" in gradle,
    "terrain worker packaged locally": "workers/terrain-column.worker.js" in html and "self.onmessage" in worker,
    "worker has no network dependency": "fetch(" not in worker and "XMLHttpRequest" not in worker,
    "worker computes typed height and biome arrays": "new Int16Array(count)" in worker and "new Uint8Array(count)" in worker,
    "special dimensions preserve island descriptors": "islandMask" in worker and "islandTop" in worker and "islandBottom" in worker,
    "worker validates world seed and dimension on return": "data.worldSeed===job.worldSeed" in html and "currentDimension!==job.dimension" in html,
    "terrain worker uses transferable arrays": "result.heights.buffer" in worker and "result.biomeIndices.buffer" in worker,
    "generator accepts precomputed terrain columns": "function generateChunk(cx,cz,terrainData=null,vegetationPlan=null)" in html and "terrainData.heights[terrainIndex]" in html,
    "terrain worker leaves world mutations on main thread": "bmCommitGeneratedChunk(job.item,terrainData)" in html and "voxelMap.set(k,type)" in html,
    "synchronous generation fallback retained": "bmCommitGeneratedChunk(item,null)" in html,
    "worker startup failure falls back": "data.type==='init-error'" in html and "bmTerrainWorkerDisabled=true" in html,
    "loading diagnostics include terrain worker": "bmTerrainWorkerJob?1:0" in html and "Preparing terrain columns…" in html,
}
for name in helper_names:
    main_fn = function_source(html, name)
    worker_fn = function_source(worker, name)
    checks[f"exact terrain algorithm reused: {name}"] = main_fn is not None and worker_fn == main_fn

# The storage-backed dimension helpers are intentionally replaced with worker config reads.
checks["worker dimension helpers use explicit config"] = (
    "function isEclipseDimension(){return BM_DIMENSION==='eclipse';}" in worker and
    "function isSkylandsDimension(){return BM_DIMENSION==='skylands';}" in worker
)

for label, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + label)
if not all(checks.values()):
    raise SystemExit(1)
print(f"PASS: {len(checks)}/{len(checks)} terrain-worker checks")
