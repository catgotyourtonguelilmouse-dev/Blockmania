
'use strict';
let WORLD_SEED=1,WORLD_SIZE=1048576,WORLD_BOTTOM=-96,WORLD_CENTER=524288;
let BIOME_SIZE=32768,BIOME_TRANSITION_WIDTH=320,OCEAN_GRID=8192,POND_GRID=1024;
let ECLIPSE_CENTER_X=WORLD_CENTER+192000,ECLIPSE_CENTER_Z=WORLD_CENTER-192000;
let BIOMES={},BIOME_LIST=[],BM_BIOME_OVERRIDES={},ECLIPSE_BIOME={id:'eclipse',surface:'end_stone',subsoil:'purpur_block',subsoilDepth:5,treeRate:0,grassRate:0,flowerRate:0,waterRate:0,temperature:-.35,humidity:0};
let OCEAN_BIOME={id:'ocean',surface:'sand',subsoil:'sand',subsoilDepth:6,treeRate:0,elevation:-7,relief:1.0,noiseSeed:109};
let BM_DIMENSION='overworld',BM_READY=false;

function configure(c){
 if(!c||!Number.isSafeInteger(c.worldSeed)||!Number.isInteger(c.chunkSize)||c.chunkSize<1||c.chunkSize>64)throw new Error('Invalid terrain worker configuration');
 WORLD_SEED=c.worldSeed;WORLD_SIZE=c.worldSize;WORLD_BOTTOM=c.worldBottom;WORLD_CENTER=c.worldCenter;
 BIOME_SIZE=c.biomeSize;BIOME_TRANSITION_WIDTH=c.biomeTransitionWidth;OCEAN_GRID=c.oceanGrid;POND_GRID=c.pondGrid;
 BIOMES=c.biomes||{};BIOME_LIST=Array.isArray(c.biomeList)?c.biomeList:Object.keys(BIOMES);BM_BIOME_OVERRIDES=c.biomeOverrides||{};
 ECLIPSE_BIOME=c.eclipseBiome||ECLIPSE_BIOME;OCEAN_BIOME=c.oceanBiome||OCEAN_BIOME;
 ECLIPSE_CENTER_X=WORLD_CENTER+192000;ECLIPSE_CENTER_Z=WORLD_CENTER-192000;
 if(!BIOME_LIST.length||!BIOMES.plains)throw new Error('Missing biome definitions');
 BM_READY=true;
}

function seeded(x,z,salt=0){
 let n=Math.sin(x*127.1+z*311.7+salt*74.7+WORLD_SEED*.000137)*43758.5453123;
 return n-Math.floor(n);
}
function smoothstep01(v){v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);}
function isEclipseDimension(){return BM_DIMENSION==='eclipse';}
function isSkylandsDimension(){return BM_DIMENSION==='skylands';}
function skyIslandAt(x,z){
 const gx=Math.floor(x/96),gz=Math.floor(z/96);
 for(let ix=-1;ix<=1;ix++)for(let iz=-1;iz<=1;iz++){
  const cx=gx+ix,cz=gz+iz;
  const chance=seeded(cx,cz,22901);
  if(chance<.48)continue;
  const px=cx*96+48+(seeded(cx,cz,22903)-.5)*34;
  const pz=cz*96+48+(seeded(cx,cz,22907)-.5)*34;
  const dx=x-px,dz=z-pz,d=Math.hypot(dx,dz);
  const radius=17+seeded(cx,cz,22911)*25;
  if(d<radius){const edge=1-d/radius;const top=142+Math.floor(seeded(cx,cz,22913)*34)+Math.floor(edge*5);return {cx:px,cz:pz,d,radius,top,edge,seed:chance};}
 }
 return null;
}
function eclipseIslandAt(x,z){
 const dx0=x-ECLIPSE_CENTER_X,dz0=z-ECLIPSE_CENTER_Z,dist0=Math.hypot(dx0,dz0);
 if(dist0<78){const edge=1-dist0/78;return {cx:ECLIPSE_CENTER_X,cz:ECLIPSE_CENTER_Z,d:dist0,radius:78,top:144+Math.floor(edge*3),bottom:103,edge,central:true};}
 const grid=192,gx=Math.floor(dx0/grid),gz=Math.floor(dz0/grid);
 for(let ix=-1;ix<=1;ix++)for(let iz=-1;iz<=1;iz++){
  const cx=gx+ix,cz=gz+iz;if(cx===0&&cz===0)continue;
  const chance=seeded(cx,cz,35001);if(chance<.43)continue;
  const px=ECLIPSE_CENTER_X+cx*grid+96+(seeded(cx,cz,35003)-.5)*34;
  const pz=ECLIPSE_CENTER_Z+cz*grid+96+(seeded(cx,cz,35007)-.5)*34;
  const dx=x-px,dz=z-pz,d=Math.hypot(dx,dz),radius=25+seeded(cx,cz,35011)*28;
  if(d<radius){const edge=1-d/radius,top=116+Math.floor(seeded(cx,cz,35013)*25)+Math.floor(edge*4),depth=10+Math.floor(seeded(cx,cz,35017)*15);return {cx:px,cz:pz,d,radius,top,bottom:top-depth,edge,central:false};}
 }
 return null;
}
function oceanAt(x,z){
 if(x<0||z<0||x>=WORLD_SIZE||z>=WORLD_SIZE)return null;
 if(Math.hypot(x-WORLD_CENTER,z-WORLD_CENTER)<7200)return null;
 const gx=Math.floor(x/OCEAN_GRID),gz=Math.floor(z/OCEAN_GRID);
 let best=null;
 for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
  const cx=gx+ox,cz=gz+oz;
  if(seeded(cx,cz,30101)>.19)continue;
  const px=cx*OCEAN_GRID+OCEAN_GRID*(.22+seeded(cx,cz,30103)*.56);
  const pz=cz*OCEAN_GRID+OCEAN_GRID*(.22+seeded(cx,cz,30107)*.56);
  const rx=1450+seeded(cx,cz,30111)*1050,rz=1320+seeded(cx,cz,30113)*980;
  const d=Math.sqrt(((x-px)/rx)**2+((z-pz)/rz)**2);
  if(d<1&&(!best||d<best.d)){
   best={cx,cz,cxWorld:px,czWorld:pz,d,rx,rz,level:14+Math.floor(seeded(cx,cz,30117)*3)};
  }
 }
 return best;
}
function macroBiomeAt(tileX,tileZ){
 const override=BM_BIOME_OVERRIDES[`${tileX},${tileZ}`];if(override&&BIOMES[override])return BIOMES[override];
 // The central starting region is deliberately plains, then the world opens
 // into large 32k biomes and occasional 64k biome provinces.
 const centerTile=Math.floor(WORLD_CENTER/BIOME_SIZE);
 if(Math.abs(tileX-centerTile)<=0&&Math.abs(tileZ-centerTile)<=0)return BIOMES.plains;
 const groupX=Math.floor(tileX/2),groupZ=Math.floor(tileZ/2);
 if(seeded(groupX,groupZ,2711)<.22){
  const idx=Math.floor(seeded(groupX,groupZ,2712)*BIOME_LIST.length);
  return BIOMES[BIOME_LIST[idx]];
 }
 // Weight common woodland/plains types slightly above rare exotic regions.
 const weights=[1.0,1.15,1.0,1.0,1.25,1.0,1.0,1.1,1.0,1.0,1.0,1.0,1.0,0.8,0.8,1.0,1.0,0.75,0.85];
 const sum=weights.reduce((a,b)=>a+b,0);
 let roll=seeded(tileX,tileZ,2713)*sum;
 for(let i=0;i<BIOME_LIST.length;i++){roll-=weights[i]||.8;if(roll<=0)return BIOMES[BIOME_LIST[i]];}
 return BIOMES.plains;
}
function microBiomeAt(x,z,base){
 const tx=Math.floor(x/BIOME_SIZE),tz=Math.floor(z/BIOME_SIZE);if(BM_BIOME_OVERRIDES[`${tx},${tz}`])return base;
 if(Math.hypot(x-WORLD_CENTER,z-WORLD_CENTER)<640)return base;
 // Small 1k-scale patches sit inside the larger regions: flower meadows,
 // birch groves, rocky shelves and mushroom clearings.
 const gx=Math.floor(x/1024),gz=Math.floor(z/1024);
 if(seeded(gx,gz,2721)<.965)return base;
 const cx=gx*1024+256+seeded(gx,gz,2723)*512;
 const cz=gz*1024+256+seeded(gx,gz,2727)*512;
 const radius=72+seeded(gx,gz,2729)*100;
 if(Math.hypot(x-cx,z-cz)>radius)return base;
 const pick=seeded(gx,gz,2731);
 if(pick<.30)return BIOMES.flowerMeadow;
 if(pick<.55)return BIOMES.birchGrove;
 if(pick<.79)return BIOMES.rockyOutcrop;
 return BIOMES.mushroomGrove;
}
function biomeAt(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z))return BIOMES.plains;
 if(!isEclipseDimension()&&!isSkylandsDimension()){const override=BM_BIOME_OVERRIDES[`${Math.floor(x/BIOME_SIZE)},${Math.floor(z/BIOME_SIZE)}`];if(override&&BIOMES[override])return BIOMES[override];}
 if(isEclipseDimension())return ECLIPSE_BIOME;
 if(isSkylandsDimension())return {id:'skylands',name:'Skylands',treeRate:.12,grassRate:.24,flowerRate:.08,waterRate:.015,temperature:.55,humidity:.48};

 const ox=Math.floor(x/4096),oz=Math.floor(z/4096);
 const oasisPatch=seeded(ox,oz,11801)>.975;
 if(oasisPatch){
  const ocx=ox*4096+512+seeded(ox,oz,11803)*3072;
  const ocz=oz*4096+512+seeded(ox,oz,11807)*3072;
  if(Math.hypot(x-ocx,z-ocz)<190)return {id:'oasis',name:'Desert Oasis',treeRate:.08,grassRate:.42,flowerRate:.08,waterRate:.3,temperature:.78,humidity:.72};
 }

 const volcanic=seeded(Math.floor(x/384),Math.floor(z/384),9901)>.985;
 if(volcanic){
  return {id:'volcano',name:'Volcanic Wastes',treeRate:0,grassRate:.015,flowerRate:0,waterRate:.002,temperature:1.0,humidity:.08};
 }

 if(x<0||z<0||x>=WORLD_SIZE||z>=WORLD_SIZE)return BIOMES.plains;
 if(oceanAt(x,z))return OCEAN_BIOME;
 const tx=Math.floor(x/BIOME_SIZE),tz=Math.floor(z/BIOME_SIZE);
 // Large regions remain coherent; rare micro-biomes create meadow, grove,
 // rocky and mushroom clearings inside the broad biome provinces.
 return microBiomeAt(x,z,macroBiomeAt(tx,tz));
}
function biomeBlendAt(x,z){
 const tx=Math.floor(x/BIOME_SIZE),tz=Math.floor(z/BIOME_SIZE);
 const primary=macroBiomeAt(tx,tz);
 const edges=[
  {d:x-tx*BIOME_SIZE,other:macroBiomeAt(tx-1,tz)},
  {d:(tx+1)*BIOME_SIZE-1-x,other:macroBiomeAt(tx+1,tz)},
  {d:z-tz*BIOME_SIZE,other:macroBiomeAt(tx,tz-1)},
  {d:(tz+1)*BIOME_SIZE-1-z,other:macroBiomeAt(tx,tz+1)}
 ].sort((a,b)=>a.d-b.d);
 const edge=edges[0];
 if(edge.d>=BIOME_TRANSITION_WIDTH||edge.other.id===primary.id)return {primary,secondary:null,secondaryWeight:0};
 return {primary,secondary:edge.other,secondaryWeight:.5*(1-smoothstep01(edge.d/BIOME_TRANSITION_WIDTH))};
}
function blendedBiomeChoice(x,z,salt=701){
 const blend=biomeBlendAt(x,z);
 if(!blend.secondary)return microBiomeAt(x,z,blend.primary);
 // Choose the dominant broad biome, then apply a deterministic micro-biome patch.
 const major=blend.secondaryWeight>.5?blend.secondary:blend.primary;
 return microBiomeAt(x,z,major);
}
function mountainHeightAt(x,z){
 if(Math.hypot(x-WORLD_CENTER,z-WORLD_CENTER)<1800)return 0;
 // Rare mountain provinces use broad ridged noise, creating rolling foothills
 // and tall peaks without forcing a mountain into every biome.
 const gx=Math.floor(x/4096),gz=Math.floor(z/4096);
 let best=0;
 for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
  const cx=gx+ox,cz=gz+oz;
  if(seeded(cx,cz,2741)<.84)continue;
  const px=cx*4096+1100+seeded(cx,cz,2743)*1896;
  const pz=cz*4096+1100+seeded(cx,cz,2747)*1896;
  const dist=Math.hypot((x-px)*.82,(z-pz)*.82);
  const radius=1150+seeded(cx,cz,2749)*700;
  const fade=smoothstep01(1-dist/radius);
  if(fade<=0)continue;
  const ridge=Math.abs(Math.sin(x*.00145+z*.00082+seeded(cx,cz,2753)*6));
  const secondary=Math.abs(Math.cos(z*.00105-x*.00058+seeded(cx,cz,2759)*5));
  const peaks=Math.pow(.68*ridge+.32*secondary,1.55);
  best=Math.max(best,fade*(4+12*peaks));
 }
 return best;
}
function rawBiomeHeight(x,z,biome){
 const seed=biome.noiseSeed;
 const broad=Math.sin(x*.00135+seed*.37)*.92+Math.cos(z*.0012-seed*.21)*.82;
 const hills=Math.sin((x+z)*.00215+seed)*.48+Math.cos((x-z)*.0018-seed*.5)*.42;
 const detail=Math.sin(x*.012+seed)*.10+Math.cos(z*.011-seed)*.10;
 const high=mountainHeightAt(x,z);
 return Math.max(12,Math.min(30,14+biome.elevation*.42+(broad+hills+detail)*biome.relief+high*.28));
}
function naturalSurfaceHeight(x,z){
 const blend=biomeBlendAt(x,z);
 const h1=rawBiomeHeight(x,z,blend.primary);
 if(!blend.secondary)return Math.floor(h1);
 const h2=rawBiomeHeight(x,z,blend.secondary);
 return Math.floor(h1*(1-blend.secondaryWeight)+h2*blend.secondaryWeight);
}
function oasisAt(x,z){
 const gx=Math.floor(x/4096),gz=Math.floor(z/4096);
 for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
  const cx=gx+ox,cz=gz+oz;
  if(seeded(cx,cz,11801)<=.975)continue;
  const px=cx*4096+512+seeded(cx,cz,11803)*3072;
  const pz=cz*4096+512+seeded(cx,cz,11807)*3072;
  const dx=x-px,dz=z-pz,d=Math.hypot(dx,dz);
  if(d<190)return {cx:px,cz:pz,d,waterRadius:34+seeded(cx,cz,11811)*18,shoreRadius:76+seeded(cx,cz,11813)*24,level:Math.floor(naturalSurfaceHeight(Math.round(px),Math.round(pz))-2)};
 }
 return null;
}
function pondAt(x,z){
 let best=null;
 const gx=Math.floor(x/POND_GRID),gz=Math.floor(z/POND_GRID);
 for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
  const cx=gx+ox,cz=gz+oz;
  const forced=cx===Math.floor((WORLD_CENTER+30)/POND_GRID)&&cz===Math.floor((WORLD_CENTER-18)/POND_GRID);
  if(!forced&&seeded(cx,cz,1301)>.07)continue;
  const px=forced?WORLD_CENTER+30:cx*POND_GRID+POND_GRID*(.25+seeded(cx,cz,1303)*.5);
  const pz=forced?WORLD_CENTER-18:cz*POND_GRID+POND_GRID*(.25+seeded(cx,cz,1307)*.5);
  const radius=forced?9:6+seeded(cx,cz,1311)*7;
  const dx=(x-px)/(radius*1.12),dz=(z-pz)/(radius*.88),d=Math.sqrt(dx*dx+dz*dz);
  if(d<1&&(!best||d<best.d)){
   const level=naturalSurfaceHeight(Math.round(px),Math.round(pz))-1.0;
   best={d,level,radius,px,pz};
  }
 }
 return best;
}
function riverAt(x,z){
 // Meandering river corridors occur throughout the entire world, rather than
 // only beside the spawn point. Some run north-south, others east-west.
 const grid=65536;
 const gx=Math.floor(x/grid),gz=Math.floor(z/grid);
 let best=null;
 for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
  const cx=gx+ox,cz=gz+oz;
  const vertical=seeded(cx,cz,2811)>.54;
  const horizontal=seeded(cx,cz,2817)>.69;
  if(vertical){
   const baseX=cx*grid+grid*(.22+seeded(cx,cz,2821)*.56);
   const center=baseX+Math.sin(z*.000095+cx*1.7+cz)*92+Math.sin(z*.00031+cz)*24;
   const width=2.2+seeded(cx,cz,2823)*2.8;
   const d=Math.abs(x-center);
   if(d<width&&(!best||d<best.distance)){
    best={distance:d,width,level:naturalSurfaceHeight(Math.round(center),Math.floor(z))-1.2,center,axis:'z'};
   }
  }
  if(horizontal){
   const baseZ=cz*grid+grid*(.22+seeded(cx,cz,2827)*.56);
   const center=baseZ+Math.sin(x*.000091+cz*1.3+cx)*88+Math.sin(x*.00029+cx)*22;
   const width=2.0+seeded(cx,cz,2831)*2.5;
   const d=Math.abs(z-center);
   if(d<width&&(!best||d<best.distance)){
    best={distance:d,width,level:naturalSurfaceHeight(Math.floor(x),Math.round(center))-1.2,center,axis:'x'};
   }
  }
 }
 return best;
}
function surfaceHeight(x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z)||x<0||z<0||x>=WORLD_SIZE||z>=WORLD_SIZE)return WORLD_BOTTOM;
 if(isEclipseDimension()){const island=eclipseIslandAt(x,z);return island?island.top:-999;}
 if(isSkylandsDimension()){
  const island=skyIslandAt(x,z);
  return island?island.top:-999;
 }
 const ocean=oceanAt(x,z);if(ocean){const depthNoise=seeded(Math.floor(x/3),Math.floor(z/3),30141)*2.1;return Math.floor(4+ocean.d*3.2+depthNoise);}

 const oasis=oasisAt(x,z);
 if(oasis){
  const base=naturalSurfaceHeight(x,z);
  if(oasis.d<oasis.waterRadius)return Math.min(base,oasis.level-1);
  if(oasis.d<oasis.shoreRadius)return Math.min(base,oasis.level+Math.floor((oasis.d-oasis.waterRadius)*.08));
 }

 const vb=biomeAt(x,z);
 if(vb.id==='volcano'){
  const cx=Math.floor(x/384)*384+192,cz=Math.floor(z/384)*384+192;
  const dx=x-cx,dz=z-cz,d=Math.sqrt(dx*dx+dz*dz);
  const ring=Math.exp(-Math.pow((d-72)/20,2));
  const cone=Math.max(0,1-d/118);
  const caldera=Math.exp(-Math.pow(d/27,2));
  const volcanicHeight=11+Math.round(ring*25+cone*12-caldera*13+Math.sin(x*.19+z*.11)*1.4);
  return Math.max(3,volcanicHeight);
 }

 const natural=naturalSurfaceHeight(x,z);
 const pond=pondAt(x,z);
 if(pond)return Math.min(natural,Math.floor(pond.level)-1);
 const river=riverAt(x,z);
 if(river)return Math.min(natural,Math.floor(river.level)-1);
 return natural;
}

function buildTerrainColumns(data){
 if(!BM_READY)throw new Error('Terrain worker is not initialised');
 const cx=data.cx,cz=data.cz,size=data.chunkSize;
 if(!Number.isInteger(cx)||!Number.isInteger(cz)||!Number.isInteger(size)||size<1||size>64)throw new Error('Invalid chunk request');
 const x0=cx*size,z0=cz*size,count=size*size;
 const heights=new Int16Array(count),biomeIndices=new Uint8Array(count);
 const islandMask=new Uint8Array(count),islandTop=new Int16Array(count),islandBottom=new Int16Array(count);
 const islandEdge=new Float32Array(count),islandCentral=new Uint8Array(count);
 const dimension=String(data.dimension||'overworld');
 BM_DIMENSION=dimension;
 for(let lx=0;lx<size;lx++){
  const x=x0+lx;
  for(let lz=0;lz<size;lz++){
   const z=z0+lz,index=lx*size+lz;
   let h,island=null,biome;
   if(dimension==='eclipse'){
    island=eclipseIslandAt(x,z);h=island?island.top:-999;biome=ECLIPSE_BIOME;
   }else{
    h=surfaceHeight(x,z);biome=blendedBiomeChoice(x,z,83);
   }
   heights[index]=Number.isFinite(h)?Math.max(-32768,Math.min(32767,Math.trunc(h))):-999;
   const bi=BIOME_LIST.indexOf(biome&&biome.id);
   biomeIndices[index]=bi>=0&&bi<256?bi:0;
   if(island){
    islandMask[index]=1;islandTop[index]=island.top;islandBottom[index]=island.bottom;
    islandEdge[index]=island.edge;islandCentral[index]=island.central?1:0;
   }
  }
 }
 return {type:'terrain-columns',jobId:data.jobId,cx,cz,chunkSize:size,dimension,worldSeed:WORLD_SEED,
  count,heights,biomeIndices,islandMask,islandTop,islandBottom,islandEdge,islandCentral};
}

function waterSurfaceAt(x,z){
 if(isEclipseDimension())return null;
 const ocean=oceanAt(x,z);if(ocean)return ocean.level;
 const oasis=oasisAt(x,z);if(oasis&&oasis.d<oasis.waterRadius)return oasis.level;
 const pond=pondAt(x,z);if(pond)return pond.level;
 const river=riverAt(x,z);if(river)return river.level;
 return null;
}
function bmHexRgb(hex){
 let h=String(hex||'#659e45').replace('#','');
 if(/^[0-9a-fA-F]{3}$/.test(h))h=h.split('').map(c=>c+c).join('');
 if(!/^[0-9a-fA-F]{6}$/.test(h))return [0.13,0.33,0.06];
 const linear=v=>{v/=255;return v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4);};
 return [linear(parseInt(h.slice(0,2),16)),linear(parseInt(h.slice(2,4),16)),linear(parseInt(h.slice(4,6),16))];
}
function buildLodGeometry(data){
 if(!BM_READY)throw new Error('LOD worker is not initialised');
 const cx=data.cx,cz=data.cz,size=data.chunkSize;
 if(!Number.isInteger(cx)||!Number.isInteger(cz)||!Number.isInteger(size)||size<1||size>64||cx<0||cz<0||cx>=Math.ceil(WORLD_SIZE/size)||cz>=Math.ceil(WORLD_SIZE/size))throw new Error('Invalid LOD chunk request');
 const dimension=String(data.dimension||'overworld');BM_DIMENSION=dimension;
 if(data.biomeOverrides&&typeof data.biomeOverrides==='object')BM_BIOME_OVERRIDES=data.biomeOverrides;
 if(data.worldSeed!==WORLD_SEED)throw new Error('LOD world seed mismatch');
 const x0=cx*size,z0=cz*size,sampleWidth=size+2,sampleCount=sampleWidth*sampleWidth;
 const heights=new Float32Array(sampleCount),water=new Float32Array(sampleCount);water.fill(NaN);
 const sampleIndex=(x,z)=>(x-(x0-1))*sampleWidth+(z-(z0-1));
 const dynamic=new Map();
 if(Array.isArray(data.dynamicWater))for(const v of data.dynamicWater){if(Array.isArray(v)&&v.length===3&&Number.isFinite(v[0])&&Number.isFinite(v[1])&&Number.isFinite(v[2]))dynamic.set(`${v[0]},${v[1]}`,v[2]);}
 for(let x=x0-1;x<=x0+size;x++)for(let z=z0-1;z<=z0+size;z++){
  const i=sampleIndex(x,z),d=dynamic.get(`${x},${z}`),natural=waterSurfaceAt(x+.5,z+.5);
  const ws=d!==undefined?(natural===null?d:Math.max(natural,d)):natural;
  water[i]=ws===null?NaN:ws+.025;
  heights[i]=Number.isFinite(water[i])?water[i]:surfaceHeight(x,z);
 }
 const palette=data.surfaceColors||{};const waterColor=bmHexRgb(data.waterColor||'#168bd8');
 const fallbackColor=bmHexRgb(data.fallbackColor||'#659e45');
 const positions=[],colors=[];
 const pushColor=(rgb,shade=1)=>{colors.push(rgb[0]*shade,rgb[1]*shade,rgb[2]*shade);};
 const emit=(verts,rgb,shade=1)=>{for(const v of verts){positions.push(v[0],v[1],v[2]);pushColor(rgb,shade);}};
 const heightAt=(x,z)=>heights[sampleIndex(x,z)];
 const side=(x,z,dir,y,ny,rgb)=>{
  if(!(ny<y-.05))return;let a,b;
  if(dir==='north'){a=[x,y,z];b=[x+1,y,z];}
  else if(dir==='south'){a=[x+1,y,z+1];b=[x,y,z+1];}
  else if(dir==='west'){a=[x,y,z+1];b=[x,y,z];}
  else {a=[x+1,y,z];b=[x+1,y,z+1];}
  const al=[a[0],ny,a[2]],bl=[b[0],ny,b[2]];emit([a,b,bl,a,bl,al],rgb,.76);
 };
 for(let x=x0;x<x0+size;x++)for(let z=z0;z<z0+size;z++){
  if(x<0||z<0||x>=WORLD_SIZE||z>=WORLD_SIZE)continue;
  const biome=biomeAt(x,z),ws=water[sampleIndex(x,z)],y=heightAt(x,z);
  if(isEclipseDimension()&&y<0)continue;
  const hex=Number.isFinite(ws)?waterColor:(palette[biome.surface]?bmHexRgb(palette[biome.surface]):fallbackColor);
  const a=[x,y,z],b=[x,y,z+1],c=[x+1,y,z+1],d=[x+1,y,z];
  emit([a,b,c,a,c,d],hex,1);
  side(x,z,'north',y,heightAt(x,z-1),hex);
  side(x,z,'south',y,heightAt(x,z+1),hex);
  side(x,z,'west',y,heightAt(x-1,z),hex);
  side(x,z,'east',y,heightAt(x+1,z),hex);
 }
 const p=new Float32Array(positions),c=new Float32Array(colors);
 return {type:'lod-geometry',jobId:data.jobId,cx,cz,chunkSize:size,dimension,worldSeed:WORLD_SEED,
  vertexCount:p.length/3,positions:p,colors:c};
}

self.onmessage=function(event){
 const data=event&&event.data||{};
 try{
  if(data.type==='init'){
   configure(data.config);
   self.postMessage({type:'ready',worldSeed:WORLD_SEED,biomeCount:BIOME_LIST.length});
   return;
  }
  if(data.type==='build-lod'){
   const result=buildLodGeometry(data);
   self.postMessage(result,[result.positions.buffer,result.colors.buffer]);
   return;
  }
  if(data.type==='build'){
   const result=buildTerrainColumns(data);
   self.postMessage(result,[result.heights.buffer,result.biomeIndices.buffer,result.islandMask.buffer,
    result.islandTop.buffer,result.islandBottom.buffer,result.islandEdge.buffer,result.islandCentral.buffer]);
  }
 }catch(error){
  self.postMessage({type:data.type==='init'?'init-error':data.type==='build-lod'?'lod-error':'terrain-error',
   jobId:data.jobId,cx:data.cx,cz:data.cz,error:String(error&&error.message||error)});
 }
};
