'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const workerSource=fs.readFileSync(process.argv[2],'utf8');
const config=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
let last=null;
const self={postMessage:(data)=>{last=data;}};
const context={self,Int16Array,Uint8Array,Float32Array,Math,Number,Object,String,Error};
vm.runInNewContext(workerSource,context,{filename:'terrain-column.worker.js'});
self.onmessage({data:{type:'init',config}});
assert(last&&last.type==='ready','worker initialization: '+JSON.stringify(last));
function build(jobId,cx,cz,dimension='overworld'){
 last=null;self.onmessage({data:{type:'build',jobId,cx,cz,chunkSize:16,dimension}});
 assert(last&&last.type==='terrain-columns','terrain job result: '+(last&&last.error));
 assert.strictEqual(last.count,256);
 for(const name of ['heights','biomeIndices','islandMask','islandTop','islandBottom','islandEdge','islandCentral'])
   assert.strictEqual(last[name].length,256,name+' length');
 for(const i of last.biomeIndices)assert(i<config.biomeList.length,'biome index range');
 return last;
}
const center=build(1,Math.floor(config.worldCenter/16),Math.floor(config.worldCenter/16));
const centerAgain=build(2,Math.floor(config.worldCenter/16),Math.floor(config.worldCenter/16));
assert.deepStrictEqual(Array.from(center.heights),Array.from(centerAgain.heights),'deterministic heights');
assert.deepStrictEqual(Array.from(center.biomeIndices),Array.from(centerAgain.biomeIndices),'deterministic biomes');
assert(Array.from(center.heights).some(h=>h>=12&&h<=60),'plausible overworld surface heights');
const edge=build(3,0,0);
assert(Array.from(edge.heights).every(h=>Number.isFinite(h)),'world edge heights are finite');
const ex=Math.floor((config.worldCenter+192000)/16),ez=Math.floor((config.worldCenter-192000)/16);
const eclipse=build(4,ex,ez,'eclipse');
assert(Array.from(eclipse.islandMask).some(Boolean),'central eclipse island is returned');
assert(Array.from(eclipse.heights).some(h=>h>100),'eclipse island top heights');
const sky=build(5,Math.floor(config.worldCenter/16),Math.floor(config.worldCenter/16),'skylands');
assert(sky.dimension==='skylands','skylands dimension result');
console.log('PASS: worker init, deterministic overworld, world-edge request, eclipse islands, skylands, typed output');
