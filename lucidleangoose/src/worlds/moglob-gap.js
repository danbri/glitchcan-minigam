// #moglob: the Docklands model buildings that neither the London world nor the
// Moglob cells draw. The cells leave out every building whose centroid is 1 m
// or more inside the model box (DOCKLANDS.box); the London world draws only
// map.json and context.json (a 3.5 km radius, 4 m and over, small buildings
// dropped). public/london/gap.json (extract.py --gap-only) holds the rest, and
// this file draws them as one merged mesh standing on groundAt, with index
// ranges per 500 m square so the renderer draws only the squares in view.
// Measurement, choice and limits: docs/moglob-gap-20261214.md.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Sphere,
  Mesh,
  MeshStandardMaterial,
  ShapeUtils,
  Vector2,
} from 'three'
import { floorsOf, nightRecord } from '../engine/night-windows.js'

// Index ranges per square of GAP_CHUNK metres: the renderer draws only the
// squares in view (gpu-mesh.js, geometry.userData.ranges), in a few runs.
// docs/draw-calls-20261214.md, section 8.
export const GAP_CHUNK = 500
// Draws the gap may take for the squares in view.
export const GAP_RUNS = 2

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

/**
 * The smaller buildings of a gap mode, drawn only near the eye when the
 * governor's drawn-triangle budget raises the error (moglob.js, GAP_NEAR):
 * under 12 m and under 300 m² for `all`; under 30 m and under 2,000 m² for
 * `major` (whose rows are already 12 m or 300 m² and over).
 */
export function gapMinor(mode) {
  const [h0, a0] = mode === 'major' ? [30, 2000] : [12, 300]
  return ([h, , , ring]) => h < h0 && Math.abs(ringArea(ring)) / 100 < a0
}
/** Metres within which the minor buildings stay at error factor 1; divided by the factor above it. */
export const GAP_NEAR = 2500
/** Metres within which the planar water mirror draws the minor buildings (gpu-mesh.js, mirrored view). */
export const GAP_MIRROR = 1000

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
 *   night(row) -> { use, podium, levels, seed } or null: the night-use table's
 *     facts of the row (night-windows.js); each vertex then carries the
 *     building's record (attribute panel, Uint16 x 4: nightRecord) for the
 *     shader's floor bands (gpu-mesh.js buildingNight)
 *   minor(row) -> true marks the smaller buildings: their indices follow all the
 *     others', one range a square flagged `minor`, which the renderer draws only
 *     near the eye when geometry.userData.minorDistance() says so (gpu-mesh.js).
 * Returns { mesh, reground(groundAt), ground (centre ground of each row, metres),
 * buildings, vertices, triangles, bytes }.
 */
export function gapMesh(rows, groundAt, night = null, { minor = null } = {}) {
  let corners = 0
  for (const r of rows) corners += r[3].length / 2
  const positions = new Float32Array(corners * 2 * 3)
  // Indices per chunk square, joined in a serpentine order below.
  const buckets = new Map()
  // Per building: first vertex, corner count, height, min height, sample points for the ground.
  const B = []
  let v = 0
  for (const row of rows) {
    const [h, floor, , ring] = row
    const small = !!minor?.(row)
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
    const cell = [Math.floor(cx / GAP_CHUNK), Math.floor(cz / GAP_CHUNK)]
    const ck = cell.join(':') + (small ? ':minor' : '')
    if (!buckets.has(ck)) buckets.set(ck, { cell, minor: small, indices: [], buildings: [] })
    const bucket = buckets.get(ck)
    bucket.buildings.push(B.length)
    const indices = bucket.indices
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
  // Rows of squares along x, every other row backwards: neighbours in view are
  // mostly neighbours in the index, so the drawn ranges join into few runs.
  // The minor buildings of every square after all the others, in the same order.
  const order = [...buckets.values()].sort(
    (a, b) =>
      a.minor - b.minor || a.cell[1] - b.cell[1] || (a.cell[1] & 1 ? b.cell[0] - a.cell[0] : a.cell[0] - b.cell[0]),
  )
  const indices = []
  const ranges = []
  for (const b of order) {
    ranges.push({
      start: indices.length,
      count: b.indices.length,
      sphere: new Sphere(),
      buildings: b.buildings,
      minor: b.minor,
    })
    for (const i of b.indices) indices.push(i)
  }
  const geometry = new BufferGeometry()
  const position = new BufferAttribute(positions, 3)
  geometry.setAttribute('position', position)
  // Night records, one per building, on each of its vertices (8 bytes a vertex).
  const facts = night ? rows.map((r) => night(r)) : null
  const panel = facts ? new BufferAttribute(new Uint16Array(v * 4), 4) : null
  if (panel) geometry.setAttribute('panel', panel)
  geometry.setIndex(corners * 2 > 65535 ? new BufferAttribute(Uint32Array.from(indices), 1) : indices)
  geometry.userData.ranges = ranges
  geometry.userData.maxRuns = GAP_RUNS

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
      const f = facts?.[k]
      if (f) {
        // floors from the foot of the walls (ground + min height): data, else the use's typed floor height
        const fl = floorsOf({ height: b.h - b.floor, levels: f.levels, use: f.use })
        const rec = nightRecord({ ...fl, base: g + b.floor, use: f.use, podium: f.podium, seed: f.seed })
        for (let i = b.v; i < b.v + 2 * b.n; i++) panel.array.set(rec, 4 * i)
      }
    }
    position.needsUpdate = true
    if (panel) panel.needsUpdate = true
    // Each range's sphere: around the box of its buildings' corners.
    for (const r of ranges) {
      let x0 = Infinity,
        y0 = Infinity,
        z0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity,
        z1 = -Infinity
      for (const k of r.buildings) {
        const b = B[k]
        for (let i = b.v; i < b.v + 2 * b.n; i++) {
          const x = positions[3 * i],
            y = positions[3 * i + 1],
            z = positions[3 * i + 2]
          if (x < x0) x0 = x
          if (x > x1) x1 = x
          if (y < y0) y0 = y
          if (y > y1) y1 = y
          if (z < z0) z0 = z
          if (z > z1) z1 = z
        }
      }
      r.sphere.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
      r.sphere.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2
    }
    geometry.computeBoundingSphere()
    geometry.computeBoundingBox()
  }
  reground(groundAt)

  const mesh = new Mesh(
    geometry,
    new MeshStandardMaterial({ color: new Color(GAP_COLOUR), roughness: 0.85 }),
  )
  mesh.name = 'Docklands model gap (not in the cells or the London extract)'
  // Lit windows at night (gpu-mesh.js buildingNight), from the records when given.
  mesh.material.userData.nightWindows = 1
  const triangles = indices.length / 3
  return {
    mesh,
    reground,
    ground: centre,
    buildings: rows.length,
    vertices: corners * 2,
    triangles,
    bytes: positions.byteLength + indices.length * 4 + (panel ? panel.array.byteLength : 0),
    ranges: ranges.length,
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
