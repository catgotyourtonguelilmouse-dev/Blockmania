const fs=require('fs'),vm=require('vm'),assert=require('assert');
const code=fs.readFileSync(process.argv[2],'utf8');
let response=null;
const context={self:{postMessage:m=>response=m},Number,Math,Set,Array,String,Error};
vm.runInNewContext(code,context);
const send=data=>{response=null;context.self.onmessage({data});return response;};
let r=send({type:'plan-block-updates',jobId:1,dimension:'overworld',worldSeed:42,chunkSize:16,worldSize:64,
 updates:[{x:5,y:10,z:5},{x:6,y:10,z:5},{x:7,y:10,z:5}]});
assert(r&&r.type==='block-update-plan');
assert.deepStrictEqual(Array.from(r.affectedChunks),['0,0']);
assert.strictEqual(r.updateCount,3);
r=send({type:'plan-block-updates',jobId:2,dimension:'overworld',worldSeed:42,chunkSize:16,worldSize:64,
 updates:[{x:16,y:10,z:5}]});
assert.deepStrictEqual(Array.from(r.affectedChunks).sort(),['0,0','1,0']);
r=send({type:'plan-block-updates',jobId:3,dimension:'overworld',worldSeed:42,chunkSize:16,worldSize:64,
 updates:[{x:15,y:10,z:15}]});
assert.deepStrictEqual(Array.from(r.affectedChunks).sort(),['0,0','0,1','1,0']);
assert(!Array.from(r.affectedChunks).includes('1,1'),'diagonal chunk should not be rebuilt');
r=send({type:'plan-block-updates',jobId:4,dimension:'overworld',worldSeed:42,chunkSize:16,worldSize:64,
 updates:[{x:-1,y:0,z:0},{x:64,y:0,z:0},{x:1.5,y:0,z:2},{x:1,y:0,z:1}]});
assert.deepStrictEqual(Array.from(r.affectedChunks),['0,0']);
assert.strictEqual(r.updateCount,1);
r=send({type:'plan-block-updates',jobId:5,chunkSize:0,worldSize:64,updates:[]});
assert(r&&r.type==='block-update-plan-error');
r=send({type:'plan-block-updates',jobId:6,chunkSize:16,worldSize:64,updates:Array(4097).fill({x:1,y:1,z:1})});
assert(r&&r.type==='block-update-plan-error');
console.log('Worker 5 runtime checks passed: interior edits, edge dependencies, no diagonal rebuild, bounds, invalid dimensions, oversized batches');
