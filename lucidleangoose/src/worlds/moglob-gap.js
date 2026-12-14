// #moglob: the Docklands model buildings that neither the London world nor the
// Moglob cells draw. The cells leave out every building whose centroid is 1 m
// or more inside the model box (DOCKLANDS.box); the London world draws only
// map.json and context.json (a 3.5 km radius, 4 m and over, small buildings
// dropped). public/london/gap.json (extract.py --gap-only) holds the rest, and
// this file draws them as one merged mesh standing on groundAt.
// Measurement, choice and limits: docs/moglob-gap-20261214.md.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Mesh,
  MeshStandardMaterial,
  ShapeUtils,
  Vector2,
} from 'three'

// The cells' material colour (moglob-compact.js default), so the two meet without a seam.
export const GAP_COLOUR = '#d6cbb6'

/**
 * ?gap=all | major | 0 from the route hash. Default: all, or major when the
 * vertex cap is under 1,000,000 (governor tiers below desktop: Quest, phones, iPad).
 */
export function gapMode(hash = globalThis.location?.hash ?? '', maxVertices = Infinity) {
  const q = new URLSearchParams(hash.split('?')[1] ?? '').get('gap')
  if (q === '0' || q === 'off') return 'off'
  if (q === 'all' || q === 'major') return q
  return maxVertices < 1_000_000 ? 'major' : 'all'
}

/**
 * Row numbers of gap.json to draw. `major` keeps only buildings of 12 m and
 * over or 300 m² and over (lite and Quest tiers; the smaller houses are then
 * drawn by no world, as at the cells' coarse levels).
 */
export function gapRows(gap, { major = false } = {}) {
  const out = []
  gap.buildings.forEach(([h, , , ring], j) => {
    if (!major || h >= 12 || Math.abs(ringArea(ring)) / 100 >= 300) out.push(j)
  })
  return out
}

/** Signed area of a decimetre ring (dm²). */
export function ringArea(ring) {
  let a = 0
  for (let i = 0, n = ring.length; i < n; i += 2) {
    const j = (i + 2) % n
    a += ring[i] * ring[j + 1] - ring[j] * ring[i + 1]
  }
  return a / 2
}

/**
 * One mesh of extruded footprints. Two vertices a corner (roof edge, foot):
 * no normals and no per-face vertices, because gpu-mesh lights a standard
 * material from the face (derivatives of the position). Metres, model frame,
 * like the London world's layers; the caller applies the 0.1 scale.
 *   groundAt(x, z) -> ground (frame metres)
 * Returns { mesh, reground(groundAt), ground (centre ground of each row, metres),
 * buildings, vertices, triangles, bytes }.
 */
export function gapMesh(rows, groundAt) {
  let corners = 0
  for (const r of rows) corners += r[3].length / 2
  const positions = new Float32Array(corners * 2 * 3)
  const indices = []
  // Per building: first vertex, corner count, height, min height, sample points for the ground.
  const B = []
  let v = 0
  for (const [h, floor, , ring] of rows) {
    const points = []
    for (let i = 0; i < ring.length; i += 2) points.push(new Vector2(ring[i] / 10, ring[i + 1] / 10))
    if (!ShapeUtils.isClockWise(points)) points.reverse()
    const n = points.length
    let cx = 0,
      cz = 0,
      x0 = Infinity,
      x1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity
    for (let i = 0; i < n; i++) {
      const p = points[i]
      positions[3 * (v + i)] = positions[3 * (v + n + i)] = p.x
      positions[3 * (v + i) + 2] = positions[3 * (v + n + i) + 2] = p.y
      cx += p.x / n
      cz += p.y / n
      x0 = Math.min(x0, p.x)
      x1 = Math.max(x1, p.x)
      z0 = Math.min(z0, p.y)
      z1 = Math.max(z1, p.y)
    }
    // Roof on the top ring (the London context's winding), walls from top to foot.
    for (const [a, b, c] of ShapeUtils.triangulateShape(points, [])) indices.push(v + a, v + c, v + b)
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      const ta = v + i,
        tb = v + j,
        fa = v + n + i,
        fb = v + n + j
      indices.push(fa, fb, tb, fa, tb, ta)
    }
    B.push({ v, n, h, floor, samples: [cx, cz, x0, z0, x0, z1, x1, z0, x1, z1] })
    v += 2 * n
  }
  const geometry = new BufferGeometry()
  const position = new BufferAttribute(positions, 3)
  geometry.setAttribute('position', position)
  geometry.setIndex(corners * 2 > 65535 ? new BufferAttribute(Uint32Array.from(indices), 1) : indices)

  const centre = new Float64Array(rows.length)
  function reground(ground) {
    for (let k = 0; k < B.length; k++) {
      const b = B[k],
        s = b.samples
      const g = (centre[k] = ground(s[0], s[1]))
      let low = g
      for (let k = 2; k < 10; k += 2) low = Math.min(low, ground(s[k], s[k + 1]))
      // The foot reaches the lowest ground under the footprint (slopes), the roof is h over the centre's ground.
      const top = g + b.h,
        foot = b.floor > 0 ? g + b.floor : low - 0.4
      for (let i = 0; i < b.n; i++) {
        positions[3 * (b.v + i) + 1] = top
        positions[3 * (b.v + b.n + i) + 1] = foot
      }
    }
    position.needsUpdate = true
    geometry.computeBoundingSphere()
    geometry.computeBoundingBox()
  }
  reground(groundAt)

  const mesh = new Mesh(
    geometry,
    new MeshStandardMaterial({ color: new Color(GAP_COLOUR), roughness: 0.85 }),
  )
  mesh.name = 'Docklands model gap (not in the cells or the London extract)'
  const triangles = indices.length / 3
  return {
    mesh,
    reground,
    ground: centre,
    buildings: rows.length,
    vertices: corners * 2,
    triangles,
    bytes: positions.byteLength + indices.length * 4,
  }
}

/**
 * Frame points (x, z) on a 1 km grid over the model box outside `hole`: load
 * the height tile under each before the gap takes its ground, so that groundAt
 * answers from the deepest data and does not change as the terrain streams.
 */
export function gapSamplePoints(box, hole = null, step = 1000) {
  const out = []
  for (let x = box.x0; x <= box.x1 + step - 1; x += step)
    for (let z = box.z0; z <= box.z1 + step - 1; z += step) {
      const px = Math.min(x, box.x1),
        pz = Math.min(z, box.z1)
      if (hole && px > hole.x0 && px < hole.x1 && pz > hole.z0 && pz < hole.z1) continue
      out.push([px, pz])
    }
  return out
}
