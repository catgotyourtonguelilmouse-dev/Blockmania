'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(process.argv[2],'utf8');
const start=html.indexOf('let bmValidatedPlayerChunkKey=null;');
const end=html.indexOf('\nfunction tryAutoJumpInto(nx,nz){',start);
assert(start>=0&&end>start,'spawn/collision guard must be present');
const helper=html.slice(start,end);
function makeContext({loaded=true,blocked=false,loadedSpawn=false}={}){
 const chunks=new Map();
 const CHUNK_SIZE=16,WORLD_BOTTOM=-96,SPAWN_X=100.5,SPAWN_Z=100.5;
 const player={x:24.5,y:8,z:24.5,vx:3,vy:-8,vz:2,onGround:false,coyoteTime:.1};
 const cameraPreviousPose={x:player.x,y:player.y,z:player.z};
 let saved=0,updates=0;
 const chunkKey=(x,z)=>`${x},${z}`;
 if(loaded)chunks.set(chunkKey(1,1),{lodOnly:false});
 if(loadedSpawn)chunks.set(chunkKey(6,6),{lodOnly:false});
 const isSolid=(x,y,z)=>blocked && y>=7 && y<10;
 const ctx={chunks,CHUNK_SIZE,WORLD_BOTTOM,SPAWN_X,SPAWN_Z,player,cameraPreviousPose,
  chunkKey,isSolid,findSurface:()=>10,bmCurrentTerrainDimension:()=>'overworld',
  saveWorldPosition:()=>{saved++;},updateChunks:()=>{updates++;},
  get saved(){return saved;},get updates(){return updates;},Math,Number};
 vm.createContext(ctx);vm.runInContext(helper,ctx);
 return ctx;
}
// Missing collision chunk pauses vertical/horizontal movement rather than falling in void.
{
 const c=makeContext({loaded:false});
 assert.strictEqual(c.bmValidatePlayerChunkPosition(),false);
 assert.strictEqual(c.player.vy,0);assert.strictEqual(c.player.vx,0);
}
// A valid underground/cave position with clear body space is preserved.
{
 const c=makeContext({loaded:true,blocked:false});
 c.player.y=-20;
 assert.strictEqual(c.bmValidatePlayerChunkPosition(),true);
 assert.strictEqual(c.player.y,-20);
}
// An embedded/stale saved position is moved to the nearest clear surface.
{
 const c=makeContext({loaded:true,blocked:true});
 assert.strictEqual(c.bmValidatePlayerChunkPosition(),true);
 assert(Math.abs(c.player.y-12.7)<1e-8);
 assert.strictEqual(c.player.vx,0);assert.strictEqual(c.player.vy,0);assert.strictEqual(c.player.vz,0);
 assert.strictEqual(c.saved,1);
}
// With no loaded safe column, deterministic world spawn is requested and simulation waits.
{
 const c=makeContext({loaded:true,blocked:true,loadedSpawn:false});
 // Force all nearby positions (including the current chunk) to remain embedded.
 c.isSolid=(x,y,z)=>y>=7&&y<20;
 assert.strictEqual(c.bmValidatePlayerChunkPosition(),false);
 assert.strictEqual(c.player.x,c.SPAWN_X);assert.strictEqual(c.player.z,c.SPAWN_Z);
 assert.strictEqual(c.updates,1);
}
console.log('PASS: 4 spawn/collision runtime scenarios');
