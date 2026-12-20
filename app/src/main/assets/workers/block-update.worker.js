/* Blockmania Worker 5: coalesced block-edit impact planning.
   This worker receives immutable edit coordinates only. It does not touch
   voxel/world state, DOM, Three.js objects, or GPU resources. */
'use strict';

function addChunk(set, cx, cz, worldChunks) {
  if (cx < 0 || cz < 0 || cx >= worldChunks || cz >= worldChunks) return;
  set.add(cx + ',' + cz);
}

self.onmessage = function (event) {
  const data = event.data || {};
  if (data.type !== 'plan-block-updates') return;
  try {
    const size = Number(data.chunkSize);
    const worldSize = Number(data.worldSize);
    if (!Number.isInteger(size) || size < 1 || !Number.isInteger(worldSize) || worldSize < 1 || worldSize % size !== 0) {
      throw new Error('Invalid world/chunk dimensions');
    }
    if (!Array.isArray(data.updates) || data.updates.length > 4096) {
      throw new Error('Invalid block-update batch');
    }
    const worldChunks = worldSize / size;
    const affected = new Set();
    let accepted = 0;
    for (const edit of data.updates) {
      if (!edit || !Number.isSafeInteger(edit.x) || !Number.isSafeInteger(edit.y) || !Number.isSafeInteger(edit.z)) continue;
      const x = edit.x, z = edit.z;
      if (x < 0 || z < 0 || x >= worldSize || z >= worldSize) continue;
      const cx = Math.floor(x / size), cz = Math.floor(z / size);
      const lx = x - cx * size, lz = z - cz * size;
      addChunk(affected, cx, cz, worldChunks);
      // Adjacent horizontal chunk meshes only need rebuilding when the
      // changed voxel touches a chunk boundary. No diagonal remesh is needed:
      // chunk face visibility only depends on the six axis-aligned neighbours.
      if (lx === 0) addChunk(affected, cx - 1, cz, worldChunks);
      if (lx === size - 1) addChunk(affected, cx + 1, cz, worldChunks);
      if (lz === 0) addChunk(affected, cx, cz - 1, worldChunks);
      if (lz === size - 1) addChunk(affected, cx, cz + 1, worldChunks);
      accepted++;
    }
    self.postMessage({
      type: 'block-update-plan',
      jobId: data.jobId,
      dimension: data.dimension,
      worldSeed: data.worldSeed,
      updateCount: accepted,
      affectedChunks: Array.from(affected)
    });
  } catch (error) {
    self.postMessage({
      type: 'block-update-plan-error',
      jobId: data.jobId,
      error: String(error && error.message || error)
    });
  }
};
