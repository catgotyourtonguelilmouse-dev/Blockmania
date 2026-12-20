from pathlib import Path
import re
p=Path(__file__).resolve().parents[1]/'app/src/main/assets/index.html'
s=p.read_text()
checks={
 'android app marker': "document.body.classList.add('bm-android-app');window.BM_ANDROID_APP=true;" in (Path(__file__).resolve().parents[1]/'app/src/main/java/com/blockmania/bedrock/MainActivity.kt').read_text(),
 '81 chunk radius': 'CHUNK_RADIUS=window.BM_ANDROID_APP?4' in s,
 'early Android marker': s.index('id="bm-android-early-bootstrap"') < s.index('CHUNK_RADIUS=window.BM_ANDROID_APP?4'),
 'cached LOD height samples': 'sampleWidth=CHUNK_SIZE+2' in s,
 'LOD tree silhouettes': 'if(!treeAt(tx,tz))continue;' in s[s.index('function generateLodChunk'):s.index('function queueChunkMesh')],
 'LOD landmark silhouettes': 'worldStructureDescriptor(gx,gz)' in s[s.index('function generateLodChunk'):s.index('function queueChunkMesh')],
 'unneeded LOD normals removed': 'geo.computeVertexNormals()' not in s[s.index('function generateLodChunk'):s.index('function queueChunkMesh')],
 '3 chunk prefetch priority': 'dist<=3.25' in s,
 'chunk generation retries': 'BM_CHUNK_MAX_RETRIES=3' in s,
 'mesh retry': 'bmRetryChunkMesh' in s,
 'progressive spawn recovery': 'if(!remaining&&!spawnReady){' in s and 'Preparing starting chunk…' in s,
 'touch short tap action': 'if(!interactUseTarget())place()' in s,
 'hold to run': 'id="run"' in s and "keys.ShiftLeft=!!on" in s,
 'portal board hidden app only': 'body.bm-android-app #skylandsPortalPanel' in s,
 'dimension switching preserved': 'window.__bmSetSkylandsDimension' in s and 'setEclipseDimension' in s,
 'day badge': 'id="bmAppDay"' in s,
}
for k,v in checks.items(): print(('PASS' if v else 'FAIL')+' '+k)
if not all(checks.values()): raise SystemExit(1)
