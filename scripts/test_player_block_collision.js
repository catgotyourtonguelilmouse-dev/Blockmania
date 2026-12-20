'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(process.argv[2],'utf8');
const start=html.indexOf('function bmHorizontalCollisionSamples(');
const end=html.indexOf('\nfunction movePlayerStep(dt){',start);
assert(start>=0&&end>start,'leading-edge collision sampler must exist');
const helper=html.slice(start,end);
const ctx={Math};
vm.createContext(ctx);vm.runInContext(helper,ctx);
const r=.24;
function near(a,b){assert(Math.abs(a-b)<1e-9,`${a} != ${b}`);}
{
 const pts=ctx.bmHorizontalCollisionSamples('x',.80,2.0,.62,2.0,.18,r);
 assert.strictEqual(pts.length,5);
 near(pts[0][0],1.04); // leading edge, not the player centre
 assert(pts.every(([x,z])=>Math.hypot(x-.80,z-2.0)<=r+1e-9));
}
{
 const pts=ctx.bmHorizontalCollisionSamples('x',.80,2.0,.98,2.0,-.18,r);
 near(pts[0][0],.56);
 assert(pts.every(([x,z])=>Math.hypot(x-.80,z-2.0)<=r+1e-9));
}
{
 const pts=ctx.bmHorizontalCollisionSamples('z',2.0,.80,2.0,.62,.18,r);
 near(pts[0][1],1.04);
 assert(pts.every(([x,z])=>Math.hypot(x-2.0,z-.80)<=r+1e-9));
}
{
 const pts=ctx.bmHorizontalCollisionSamples('z',2.0,.80,2.0,.98,-.18,r);
 near(pts[0][1],.56);
 assert(pts.every(([x,z])=>Math.hypot(x-2.0,z-.80)<=r+1e-9));
}
console.log('PASS: 4 leading-edge capsule geometry scenarios');
