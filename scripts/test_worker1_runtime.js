'use strict';
const fs = require('fs');
const vm = require('vm');
const workerPath = process.argv[2] || 'app/src/main/assets/workers/chunk-face-mask.worker.js';
const source = fs.readFileSync(workerPath, 'utf8');
let result = null;
const self = { postMessage: data => { result = data; } };
const context = { self, Int32Array, Uint8Array, Map, Number, String, Error, Math };
vm.runInNewContext(source, context);
function run(data) {
  result = null;
  self.onmessage({ data });
  return result;
}
function assert(condition, message) {
  if (!condition) throw new Error(message);
}
let out = run({
  jobId: 1, count: 2,
  coords: new Int32Array([0,0,0, 1,0,0]),
  flags: new Uint8Array([1,1])
});
assert(out && !out.error && out.masks[0] === 62 && out.masks[1] === 61,
  'adjacent full-cube face culling');

out = run({
  jobId: 2, count: 2,
  coords: new Int32Array([0,0,0, 1,0,0]),
  flags: new Uint8Array([1,7])
});
assert(out && !out.error && out.masks[0] === 63 && out.masks[1] === 63,
  'door visibility rules');

out = run({
  jobId: 3, count: 2,
  coords: new Int32Array([0,0,0, 1,0,0]),
  flags: new Uint8Array([3,1])
});
assert(out && !out.error && out.masks[0] === 63, 'partial-shape visibility');

out = run({
  jobId: 4, count: 2,
  coords: new Int32Array([0,0,0, 1,0,0]),
  flags: new Uint8Array([1,9])
});
assert(out && !out.error && out.masks[0] === 62,
  'torch face-culling parity');

out = run({
  jobId: 5, count: 1,
  coords: new Int32Array([0,0,0]),
  flags: new Uint8Array([1]),
  externalCoords: new Int32Array([1,0,-1, 1,-1,-1]),
  externalFlags: new Uint8Array([1,1])
});
assert(out && !out.error && Math.abs(out.aoValues[0] / 255 - 0.81) <= 0.01,
  'ambient occlusion calculation');

out = run({
  jobId: 6, count: 1,
  coords: new Int32Array([0,0,0]),
  flags: new Uint8Array([1]),
  externalCoords: new Int32Array([1,0,-1]),
  externalFlags: new Uint8Array([9])
});
assert(out && !out.error && out.aoValues[0] === 255,
  'torch must not occlude ambient occlusion');

console.log('PASS: 6 worker runtime scenarios');
