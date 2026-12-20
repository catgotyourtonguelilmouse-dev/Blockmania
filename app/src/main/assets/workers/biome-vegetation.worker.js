/* Blockmania Worker 4: deterministic vegetation placement expansion.
   Receives immutable tree descriptors; returns trunk and canopy voxel placements.
   No world state, DOM, Three.js, or GPU objects cross this boundary. */
"use strict";
function seeded(x,z,salt,seed){
  const n=Math.sin(x*127.1+z*311.7+salt*74.7+seed*.000137)*43758.5453123;
  return n-Math.floor(n);
}
self.onmessage = (event) => {
  const d=event.data||{};
  if(d.type!=="plan-vegetation")return;
  try{
    if(!Array.isArray(d.trees)||d.trees.length>512)throw new Error("Invalid vegetation snapshot");
    const placements=[];
    for(const t of d.trees){
      const x=t.x|0,z=t.z|0,h=t.surface|0,trunk=t.trunk|0;
      const biome=String(t.biome||"");
      const wood=String(t.wood||"wood"),leaves=String(t.leaves||"leaves");
      for(let y=h+1;y<=h+trunk;y++)placements.push([x,y,z,wood]);
      for(let layer=-1;layer<=2;layer++){
        const radius=biome==="redwoodForest"?(layer===-1||layer===2?2:3):
          biome==="jungle"?(layer===-1?1:3):
          (layer===-1||layer===2)?1:2;
        for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++){
          if(dx===0&&dz===0&&layer<=0)continue;
          const edge=Math.max(Math.abs(dx),Math.abs(dz));
          if(edge>radius)continue;
          const variation=seeded(x+dx*11+layer*17,z+dz*7,51,d.worldSeed);
          if(edge===radius&&variation<.13)continue;
          if(radius===2&&Math.abs(dx)===2&&Math.abs(dz)===2&&variation<.78)continue;
          if(biome==="pinkForest"&&edge===1&&variation>.88)continue;
          placements.push([x+dx,h+trunk-1+layer,z+dz,leaves]);
        }
      }
    }
    self.postMessage({type:"vegetation-plan",jobId:d.jobId,cx:d.cx,cz:d.cz,
      worldSeed:d.worldSeed,dimension:d.dimension,placements});
  }catch(error){
    self.postMessage({type:"plan-error",jobId:d.jobId,cx:d.cx,cz:d.cz,error:String(error&&error.message||error)});
  }
};
