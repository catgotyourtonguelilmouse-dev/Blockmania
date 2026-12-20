'use strict';
const fs=require('fs');
const vm=require('vm');
const assert=require('assert');
const workerSource=fs.readFileSync(process.argv[2]||'app/src/main/assets/workers/chunk-geometry.worker.js','utf8');
let last=null,transfers=null;
const self={postMessage:(data,list)=>{last=data;transfers=list||[];}};
const context={self,Int32Array,Uint16Array,Uint8Array,Float32Array,Number,Math,Array,Error,String};
vm.runInNewContext(workerSource,context,{filename:'chunk-geometry.worker.js'});
function run(data){last=null;transfers=null;self.onmessage({data});return last;}
function base(count){
 return {
  type:'build',jobId:1,count,
  coords:new Int32Array(count*3),
  textureIndices:new Uint16Array(count),
  faceMasks:new Uint8Array(count),
  paintTints:new Float32Array(count*3).fill(1),
  aoValues:new Uint8Array(count*24).fill(255),
  atlasCols:64,atlasRows:4,
  faceTints:[
   .79,.82,.76,.79,.82,.76,1,1,1,.5,.55,.5,.8,.84,.78,.72,.77,.72
  ]
 };
}
let job=base(1);
job.coords.set([10,20,30]);job.textureIndices[0]=7;job.faceMasks[0]=63;
let out=run(job);
assert(out&&out.type==='chunk-geometry','full-cube geometry result');
assert.strictEqual(out.vertexCount,36,'six faces produce 36 vertices');
assert.strictEqual(out.positions.length,108);
assert.strictEqual(out.normals.length,108);
assert.strictEqual(out.uvs.length,72);
assert.strictEqual(out.colors.length,108);
assert.strictEqual(transfers.length,4,'all geometry buffers transferable');
assert.deepStrictEqual(Array.from(out.positions.slice(0,9)),[11,20,30,11,21,30,11,21,31],
 'first +X face position order');
assert(out.uvs.every(v=>v>=0&&v<=1),'atlas UVs remain normalized');
assert(out.colors[0]<1&&out.colors[0]>0,'face tint and AO applied');

job=base(2);
job.coords.set([0,0,0,1,0,0]);
job.textureIndices.set([1,2]);
job.faceMasks.set([62,61]); // adjacent cubes: five visible faces each
out=run(job);
assert.strictEqual(out.vertexCount,60,'adjacent cube masks emit ten faces');
assert.strictEqual(out.positions[0],0,'first visible face belongs to first cube');

job=base(1);
job.faceMasks[0]=0;
out=run(job);
assert.strictEqual(out.vertexCount,0,'fully occluded cube emits no geometry');
assert.strictEqual(out.positions.length,0);

job=base(1);
job.faceMasks[0]=1;
job.paintTints.set([.5,.75,1]);
job.aoValues[0]=128;
out=run(job);
assert.strictEqual(out.vertexCount,6,'single visible face emits two triangles');
assert(Math.abs(out.colors[0]-(job.faceTints[0]*.5*(128/255)))<1e-6,
 'paint tint and AO multiply face tint');

job=base(1);
job.coords=new Int32Array(2);
out=run(job);
assert(out&&out.type==='chunk-geometry-error','malformed snapshot rejected');

console.log('PASS: Worker 3 runtime — full cube, culling masks, zero-face case, paint/AO, transfers, validation');
