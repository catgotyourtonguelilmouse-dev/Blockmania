const fs=require('fs'),vm=require('vm'),assert=require('assert');
const code=fs.readFileSync(process.argv[2],'utf8');
let response=null;
const ctx={self:{postMessage:m=>response=m},Math};
vm.runInNewContext(code,ctx);
ctx.self.onmessage({data:{type:'plan-vegetation',jobId:7,cx:2,cz:3,dimension:'overworld',worldSeed:123,
 trees:[{x:32,z:48,surface:10,trunk:5,biome:'plains',wood:'wood',leaves:'leaves'}]}});
assert(response&&response.type==='vegetation-plan');
assert.strictEqual(response.jobId,7);
assert(response.placements.some(p=>p[1]===11&&p[3]==='wood'));
assert(response.placements.some(p=>p[3]==='leaves'));
response=null;
ctx.self.onmessage({data:{type:'plan-vegetation',jobId:8,trees:[]}});
assert(response&&response.type==='vegetation-plan'&&response.placements.length===0);
console.log('Worker 4 runtime checks passed');
