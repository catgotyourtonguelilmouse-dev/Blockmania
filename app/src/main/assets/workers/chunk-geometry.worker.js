'use strict';

/*
 * Blockmania Worker 3 — solid-block chunk mesh attribute preparation.
 *
 * Input is an immutable snapshot of full-cube voxels and Worker 1 visibility/AO
 * results. The worker builds transferable position, normal, atlas-UV and color
 * buffers. It does not access the DOM, Three.js, GPU resources or world state.
 */
const FACE_VERTICES = [
  [[1,0,0],[1,1,0],[1,1,1],[1,0,1]],
  [[0,0,1],[0,1,1],[0,1,0],[0,0,0]],
  [[0,1,0],[0,1,1],[1,1,1],[1,1,0]],
  [[0,0,1],[0,0,0],[1,0,0],[1,0,1]],
  [[1,0,1],[1,1,1],[0,1,1],[0,0,1]],
  [[0,0,0],[0,1,0],[1,1,0],[1,0,0]]
];
const FACE_NORMALS = [
  [1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]
];
const TRI = [0,1,2,0,2,3];

function validate(data) {
  const count = Number(data.count);
  if (!Number.isInteger(count) || count < 0 ||
      !data.coords || data.coords.length !== count * 3 ||
      !data.textureIndices || data.textureIndices.length !== count ||
      !data.faceMasks || data.faceMasks.length !== count ||
      !data.paintTints || data.paintTints.length !== count * 3 ||
      !data.aoValues || data.aoValues.length !== count * 24) {
    throw new Error('Invalid chunk geometry snapshot');
  }
  const cols = Number(data.atlasCols), rows = Number(data.atlasRows);
  if (!Number.isInteger(cols) || cols < 1 || cols > 256 ||
      !Number.isInteger(rows) || rows < 1 || rows > 65536) {
    throw new Error('Invalid block atlas dimensions');
  }
  if (!Array.isArray(data.faceTints) || data.faceTints.length !== 18 ||
      data.faceTints.some(v => !Number.isFinite(v))) {
    throw new Error('Invalid face tint configuration');
  }
  return { count, cols, rows };
}

function atlasUv(textureIndex, faceIndex, localU, localV, rows, cols) {
  const cell = textureIndex * 6 + faceIndex;
  const pad = 0.5 / 32;
  const span = 1 - 2 * pad;
  const cellU = pad + localU * span;
  const atlasRow = Math.floor(cell / cols);
  const atlasCol = cell % cols;
  const canvasV = atlasRow + pad + (1 - localV) * span;
  return [(atlasCol + cellU) / cols, 1 - canvasV / rows];
}

function build(data) {
  const { count, cols, rows } = validate(data);
  let faceCount = 0;
  for (let i = 0; i < count; i++) {
    let mask = data.faceMasks[i] & 63;
    while (mask) {
      faceCount += mask & 1;
      mask >>>= 1;
    }
  }
  const vertexCount = faceCount * 6;
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const colors = new Float32Array(vertexCount * 3);
  let vertex = 0;

  for (let i = 0; i < count; i++) {
    const p = i * 3;
    const x = data.coords[p], y = data.coords[p + 1], z = data.coords[p + 2];
    const textureIndex = data.textureIndices[i];
    const paintR = data.paintTints[p], paintG = data.paintTints[p + 1], paintB = data.paintTints[p + 2];
    const mask = data.faceMasks[i] & 63;
    if (!mask) continue;

    for (let face = 0; face < 6; face++) {
      if (!(mask & (1 << face))) continue;
      const normal = FACE_NORMALS[face];
      const tintOffset = face * 3;
      const tintR = data.faceTints[tintOffset] * paintR;
      const tintG = data.faceTints[tintOffset + 1] * paintG;
      const tintB = data.faceTints[tintOffset + 2] * paintB;
      const corners = FACE_VERTICES[face];

      for (let triIndex = 0; triIndex < 6; triIndex++) {
        const cornerIndex = TRI[triIndex];
        const corner = corners[cornerIndex];
        const localU = (face === 0 || face === 1) ? corner[2] :
          (face === 2 || face === 3) ? corner[0] : corner[0];
        const localV = (face === 0 || face === 1) ? corner[1] :
          (face === 2 || face === 3) ? corner[2] : corner[1];
        const po = vertex * 3;
        positions[po] = x + corner[0];
        positions[po + 1] = y + corner[1];
        positions[po + 2] = z + corner[2];
        normals[po] = normal[0];
        normals[po + 1] = normal[1];
        normals[po + 2] = normal[2];

        const uv = atlasUv(textureIndex, face, localU, localV, rows, cols);
        const uo = vertex * 2;
        uvs[uo] = uv[0];
        uvs[uo + 1] = uv[1];

        const ao = data.aoValues[i * 24 + face * 4 + cornerIndex] / 255;
        colors[po] = tintR * ao;
        colors[po + 1] = tintG * ao;
        colors[po + 2] = tintB * ao;
        vertex++;
      }
    }
  }

  return { vertexCount, positions, normals, uvs, colors };
}

self.onmessage = function(event) {
  const data = event && event.data || {};
  const jobId = data.jobId;
  try {
    if (data.type !== 'build') throw new Error('Unknown chunk geometry worker request');
    const result = build(data);
    self.postMessage({
      jobId,
      type: 'chunk-geometry',
      vertexCount: result.vertexCount,
      positions: result.positions,
      normals: result.normals,
      uvs: result.uvs,
      colors: result.colors
    }, [
      result.positions.buffer,
      result.normals.buffer,
      result.uvs.buffer,
      result.colors.buffer
    ]);
  } catch (error) {
    self.postMessage({
      jobId,
      type: 'chunk-geometry-error',
      error: String(error && error.message ? error.message : error)
    });
  }
};
