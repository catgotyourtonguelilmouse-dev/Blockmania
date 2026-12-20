const fs=require('fs'),vm=require('vm'),assert=require('assert');
const code=fs.readFileSync(process.argv[2],'utf8');
const replies=[];
const context={self:{postMessage:(m)=>replies.push(m)},Math,Float32Array,Int16Array,Uint8Array,Uint8ClampedArray,Map,Number,String,Array,Object};
vm.runInNewContext(code,context);
const config={worldSeed:77,worldSize:524288,worldBottom:-96,worldCenter:262144,
 biomeSize:32768,biomeTransitionWidth:320,oceanGrid:8192,pondGrid:1024,chunkSize:16,
 biomeList:['plains','desert'],
 biomes:{plains:{id:'plains',surface:'grass_block',subsoil:'dirt',subsoilDepth:4,treeRate:.06,elevation:0,relief:1.0,noiseSeed:101},
         desert:{id:'desert',surface:'sand',subsoil:'sandstone',subsoilDepth:6,treeRate:0,elevation:-1,relief:.7,noiseSeed:203}},
 biomeOverrides:{},
 eclipseBiome:{id:'eclipse',surface:'end_stone',subsoil:'purpur_block',subsoilDepth:5,treeRate:0},
 oceanBiome:{id:'ocean',surface:'sand',subsoil:'sand',subsoilDepth:6,treeRate:0,elevation:-7,relief:1.0,noiseSeed:109}};
context.self.onmessage({data:{type:'init',config}});
assert(replies[0]&&replies[0].type==='ready','worker should initialize');
const run=data=>{replies.length=0;context.self.onmessage({data});return replies[0];};
const colors={grass_block:'#669944',sand:'#ddc27a'};
let out=run({type:'build-lod',jobId:19,cx:0,cz:0,chunkSize:16,dimension:'overworld',worldSeed:77,
 biomeOverrides:{'0,0':'desert'},surfaceColors:colors,waterColor:'#168bd8',fallbackColor:'#659e45',dynamicWater:[]});
assert(out&&out.type==='lod-geometry','worker should return LOD geometry');
assert.strictEqual(out.jobId,19);assert.strictEqual(out.cx,0);assert.strictEqual(out.cz,0);
assert(out.vertexCount>0,'terrain should produce vertices');
assert(out.positions instanceof Float32Array && out.colors instanceof Float32Array);
assert.strictEqual(out.positions.length,out.vertexCount*3);assert.strictEqual(out.colors.length,out.vertexCount*3);
const lin=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);};
assert(Math.abs(out.colors[0]-lin(0xdd))<.002,'creator biome override should select desert surface colour');
// Dynamic-fluid snapshots must override natural terrain height without changing world state.
out=run({type:'build-lod',jobId:20,cx:0,cz:0,chunkSize:16,dimension:'overworld',worldSeed:77,
 biomeOverrides:{'0,0':'desert'},surfaceColors:colors,waterColor:'#168bd8',fallbackColor:'#659e45',dynamicWater:[[0,0,10]]});
assert(out&&out.type==='lod-geometry'&&out.positions.length>0,'dynamic water request should build');
assert(Math.abs(out.positions[1]-10.025)<.001,'dynamic water column height should be reflected in LOD geometry');
assert(Math.abs(out.colors[0]-lin(0x16))<.002,'dynamic water surface should use water tint');
console.log('Worker 6 runtime checks passed; vertices='+out.vertexCount+'; biome override and dynamic water verified');
