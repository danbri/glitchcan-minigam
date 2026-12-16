// Compact boxes of the Moglob cells (layout cwplans-boxes-1, glb
// extras.blocks.compact): most buildings of a cell tile are not glTF meshes but
// 8 bytes each (east, north, footprint area, height, angle, aspect) standing on
// a 17 x 17 ground grid of the tile, read here into one instanced unit box.
// After londat docklands/globe/places.js compactInto (no pitched roofs here).
// Layout: londat cwplans/tools/place-lite.mjs COMPACT_ABOUT. Use and the
// ground measurements: docs/terrain-20261214.md.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from 'three'

const UNIT_BOX = {
  pos: [
    -0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5, -0.5, 1, -0.5, 0.5, 1, -0.5, 0.5, 1, 0.5,
    -0.5, 1, 0.5,
  ],
  idx: [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 3, 6, 7, 3, 7, 0, 0, 7, 4, 4, 7, 5, 5, 7, 6],
}

/** Height code -> metres: 0.25 m steps to 50 m, then 5 m. */
export const heightOf = (c) => (c <= 200 ? c / 4 : 50 + (c - 200) * 5)

/**
 * Decode one tile's compact block. meta = extras.blocks.compact; boxBytes and
 * gridBytes are the two buffer views (ArrayBuffer or typed array).
 * Returns boxes in the tile's glTF frame (x east, y up, z = -north) and the
 * tile's own ground: groundAt(E, N) -> metres of the tile frame's up.
 */
export function decodeCompact(meta, boxBytes, gridBytes) {
  const { groundAt, grid } = compactGround(meta, gridBytes)
  const boxes = []
  forEachBox(meta, boxBytes, groundAt, (E, N, ground, h, long, short, angle) => boxes.push({ E, N, ground, h, long, short, angle }))
  return {
    boxes,
    groundAt,
    grid,
    drop: meta.drop_m ?? 0,
    kind: meta.kind,
    colour: meta.colour,
  }
}

const dataView = (b) => new DataView(b.buffer ?? b, b.byteOffset ?? 0, b.byteLength)

/** The tile's ground grid: groundAt(E, N) -> metres of the tile frame's up, and the grid. */
function compactGround(meta, gridBytes) {
  const gd = dataView(gridBytes)
  const G = meta.grid,
    gn = G.n
  const g = new Float32Array(gn * gn)
  for (let i = 0; i < gn * gn; i++) g[i] = gd.getInt16(2 * i, true) * G.unit_m
  const groundAt = (E, N) => {
    const fx = Math.max(0, Math.min(gn - 1.000001, (E - G.e0) / G.de)),
      fy = Math.max(0, Math.min(gn - 1.000001, (N - G.n0) / G.dn))
    const i = Math.floor(fx),
      j = Math.floor(fy),
      u = fx - i,
      v = fy - j,
      o = j * gn + i
    return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + gn] * (1 - u) + g[o + gn + 1] * u) * v
  }
  return { groundAt, grid: { ...G, g } }
}

/** Each box of the block: fn(E, N, ground, h, long, short, angle), no object per box. */
function forEachBox(meta, boxBytes, groundAt, fn) {
  const d = dataView(boxBytes)
  for (let i = 0; i < meta.count; i++) {
    const E = d.getInt16(8 * i, true) * meta.q,
      N = d.getInt16(8 * i + 2, true) * meta.q
    const area = 2 ** (d.getUint8(8 * i + 4) / 10),
      h = heightOf(d.getUint8(8 * i + 5))
    const angle = (d.getUint8(8 * i + 6) / 256) * Math.PI,
      flags = d.getUint8(8 * i + 7)
    const aspect = 2 ** ((flags & 15) / 3)
    fn(E, N, groundAt(E, N), h, Math.max(0.5, Math.sqrt(area * aspect)), Math.max(0.5, Math.sqrt(area / aspect)), angle)
  }
}

function unitBoxes(count, material, colour) {
  const geometry = new BufferGeometry()
  geometry.userData.unorderedInstances = true
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(UNIT_BOX.pos), 3))
  geometry.setIndex(UNIT_BOX.idx)
  const mat = material ?? new MeshStandardMaterial({ color: new Color(colour || '#d6cbb6'), roughness: 0.85 })
  return new InstancedMesh(geometry, mat, count)
}

const placer = new Object3D()
// Box i's instance matrix (the same compose as before: position, rotation about y, scale).
function placeBox(mesh, i, drop, E, N, ground, h, long, short, angle) {
  const o = placer
  o.position.set(E, ground - drop, -N)
  o.rotation.set(0, angle, 0)
  o.scale.set(long, h + drop, short)
  o.updateMatrix()
  mesh.setMatrixAt(i, o.matrix)
}

function finishBoxes(mesh, kind) {
  mesh.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere()
  mesh.name = 'Moglob compact boxes (' + (kind ?? 'buildings') + ')'
  return mesh
}

/** One InstancedMesh of unit boxes for decoded compact boxes, in the tile's glTF frame. */
export function compactMesh(decoded, material) {
  const mesh = unitBoxes(decoded.boxes.length, material, decoded.colour)
  decoded.boxes.forEach((b, i) => placeBox(mesh, i, decoded.drop, b.E, b.N, b.ground, b.h, b.long, b.short, b.angle))
  return finishBoxes(mesh, decoded.kind)
}

/**
 * GLTFLoader result -> its scene with the compact boxes added (when the tile
 * has them). The block's ground (no boxes) is kept on scene.userData.compact.
 */
export async function withCompact(gltf, material) {
  const meta = gltf.parser?.json?.extras?.blocks?.compact
  if (!meta?.count || meta.bufferView == null || meta.grid?.bufferView == null) return gltf.scene
  const [boxBytes, gridBytes] = await Promise.all([
    gltf.parser.getDependency('bufferView', meta.bufferView),
    gltf.parser.getDependency('bufferView', meta.grid.bufferView),
  ])
  // Straight into the instance matrices: no object per box while tiles stream.
  const { groundAt, grid } = compactGround(meta, gridBytes)
  const drop = meta.drop_m ?? 0
  const mesh = unitBoxes(meta.count, material, meta.colour)
  let i = 0
  forEachBox(meta, boxBytes, groundAt, (E, N, ground, h, long, short, angle) => placeBox(mesh, i++, drop, E, N, ground, h, long, short, angle))
  gltf.scene.add(finishBoxes(mesh, meta.kind))
  // The tile's block without its boxes (decodeCompact gives them).
  gltf.scene.userData.compact = { groundAt, grid, drop, kind: meta.kind, colour: meta.colour, count: meta.count }
  return gltf.scene
}
