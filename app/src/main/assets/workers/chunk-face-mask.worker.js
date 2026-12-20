'use strict';

/*
 * Blockmania Worker 1 — Chunk face visibility + ambient-occlusion preparation.
 * The worker consumes immutable voxel snapshots and returns compact typed arrays.
 * It never reads/writes the game world, DOM, Three.js, or Android APIs.
 *
 * flags:
 *   bit 0 (1): voxel is present
 *   bit 1 (2): current voxel is a partial shape / door; do not cull faces
 *   bit 2 (4): voxel is a door; neighbouring faces remain visible
 *   bit 3 (8): current voxel is skipped / does not occlude AO (torch)
 */
const FACE_OFFSETS = [
  [ 1, 0, 0], [-1, 0, 0],
  [ 0, 1, 0], [ 0,-1, 0],
  [ 0, 0, 1], [ 0, 0,-1]
];
const FACE_VERTICES = [
  [[1,0,0],[1,1,0],[1,1,1],[1,0,1]],
  [[0,0,1],[0,1,1],[0,1,0],[0,0,0]],
  [[0,1,0],[0,1,1],[1,1,1],[1,1,0]],
  [[0,0,1],[0,0,0],[1,0,0],[1,0,1]],
  [[1,0,1],[1,1,1],[0,1,1],[0,0,1]],
  [[0,0,0],[0,1,0],[1,1,0],[1,0,0]]
];
const FACE_AO_AXES = [
  {u:[0,0,1],v:[0,1,0]},{u:[0,0,1],v:[0,1,0]},
  {u:[1,0,0],v:[0,0,1]},{u:[1,0,0],v:[0,0,1]},
  {u:[1,0,0],v:[0,1,0]},{u:[1,0,0],v:[0,1,0]}
];

function voxelKey(x,y,z){ return x + ',' + y + ',' + z; }
function aoValue(sideA, sideB, corner){
  if(sideA && sideB) return 0.48;
  return 1 - ((sideA?1:0)+(sideB?1:0)+(corner?1:0))*0.095;
}

self.onmessage = function(event){
  const data=event.data||{},jobId=data.jobId;
  try{
    const coords=data.coords,flags=data.flags;
    const externalCoords=data.externalCoords||new Int32Array(0);
    const externalFlags=data.externalFlags||new Uint8Array(0);
    const count=Number(data.count);
    if(!Number.isInteger(count)||count<0||!coords||coords.length!==count*3||
       !flags||flags.length!==count||externalCoords.length%3!==0||
       externalFlags.length!==externalCoords.length/3){
      throw new Error('Invalid chunk face/AO snapshot');
    }

    const occupied=new Map();
    for(let i=0;i<count;i++){
      const flag=flags[i];
      if(!(flag&1))continue;
      const o=i*3;
      occupied.set(voxelKey(coords[o],coords[o+1],coords[o+2]),flag);
    }
    for(let i=0;i<externalFlags.length;i++){
      const flag=externalFlags[i];
      if(!(flag&1))continue;
      const o=i*3;
      occupied.set(voxelKey(externalCoords[o],externalCoords[o+1],externalCoords[o+2]),flag);
    }

    const aoOccludes=key=>{const neighbor=occupied.get(key);return neighbor!==undefined&&!(neighbor&8);};
    const masks=new Uint8Array(count);
    const aoValues=new Uint8Array(count*24);
    for(let i=0;i<count;i++){
      const flag=flags[i];
      if(!(flag&1)||(flag&8)){masks[i]=0;continue;}
      const o=i*3,x=coords[o],y=coords[o+1],z=coords[o+2];
      let mask=63;
      if(!(flag&2)){
        for(let face=0;face<6;face++){
          const d=FACE_OFFSETS[face];
          const neighbor=occupied.get(voxelKey(x+d[0],y+d[1],z+d[2]));
          if(neighbor!==undefined&&!(neighbor&4))mask&=~(1<<face);
        }
      }
      masks[i]=mask;
      for(let face=0;face<6;face++){
        if(!(mask&(1<<face)))continue;
        const normal=FACE_OFFSETS[face],axes=FACE_AO_AXES[face],vertices=FACE_VERTICES[face];
        for(let vertexIndex=0;vertexIndex<4;vertexIndex++){
          const v=vertices[vertexIndex];
          let localU,localV;
          if(face===0||face===1){localU=v[2];localV=v[1];}
          else if(face===2||face===3){localU=v[0];localV=v[2];}
          else{localU=v[0];localV=v[1];}
          const su=localU<.5?-1:1,sv=localV<.5?-1:1;
          const ax=axes.u[0]*su,ay=axes.u[1]*su,az=axes.u[2]*su;
          const bx=axes.v[0]*sv,by=axes.v[1]*sv,bz=axes.v[2]*sv;
          const sideA=aoOccludes(voxelKey(x+normal[0]+ax,y+normal[1]+ay,z+normal[2]+az));
          const sideB=aoOccludes(voxelKey(x+normal[0]+bx,y+normal[1]+by,z+normal[2]+bz));
          const corner=aoOccludes(voxelKey(x+normal[0]+ax+bx,y+normal[1]+ay+by,z+normal[2]+az+bz));
          aoValues[i*24+face*4+vertexIndex]=Math.round(aoValue(sideA,sideB,corner)*255);
        }
      }
    }
    self.postMessage({jobId,masks,aoValues},[masks.buffer,aoValues.buffer]);
  }catch(error){
    self.postMessage({jobId,error:String(error&&error.message?error.message:error)});
  }
};
