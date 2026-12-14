// Occlusion for describe_view: is a building or the ground between the eye and
// a named thing? A CPU height grid (Float32, `cell` metres) round the eye, filled
// from the geometry the world draws: footprint prisms (the London world's
// map.json and context.json), up-facing triangles of the Moglob cell tiles and
// the boxes of their compact blocks; the ground comes from groundAt(x, z). One
// test marches from the thing towards the eye in steps of half a cell and is
// blocked where the ray is below the grid or the ground; the solid cells the
// march starts in (the thing's own building) are skipped, as in londat
// docklands/occlude.js. No GPU readback, so the answer is the same on WebGPU,
// WebGL and in Node. Scene frame metres: x east, y up (ODN), z south.
// Accuracy and limits: docs/knowledge-graph-20261214.md
export function heightGrid({ cx, cz, half = 6000, cell = 8, groundAt = () => 0 } = {}) {
  const n = Math.max(2, Math.ceil((2 * half) / cell))
  const x0 = cx - half,
    z0 = cz - half
  const h = new Float32Array(n * n).fill(-Infinity)
  const stats = { cells: n * n, cell, prisms: 0, triangles: 0, boxes: 0, filled: 0 }
  const col = (x) => Math.floor((x - x0) / cell)
  const row = (z) => Math.floor((z - z0) / cell)
  const raise = (i, j, top) => {
    if (i < 0 || j < 0 || i >= n || j >= n) return
    const k = j * n + i
    if (top > h[k]) {
      if (h[k] === -Infinity) stats.filled++
      h[k] = top
    }
  }
  /** A prism: ring flat [x0, z0, x1, z1, ...] in metres, top in metres above ODN. */
  function addPolygon(ring, top) {
    const m = ring.length / 2
    let zmin = Infinity,
      zmax = -Infinity
    for (let k = 0; k < m; k++) {
      zmin = Math.min(zmin, ring[2 * k + 1])
      zmax = Math.max(zmax, ring[2 * k + 1])
    }
    if (zmax < z0 || zmin > z0 + n * cell) return
    stats.prisms++
    let any = false
    for (let j = Math.max(0, row(zmin)); j <= Math.min(n - 1, row(zmax)); j++) {
      const z = z0 + (j + 0.5) * cell
      const xs = []
      for (let k = 0, p = m - 1; k < m; p = k++) {
        const az = ring[2 * k + 1],
          bz = ring[2 * p + 1]
        if (az > z !== bz > z)
          xs.push(ring[2 * k] + ((z - az) / (bz - az)) * (ring[2 * p] - ring[2 * k]))
      }
      xs.sort((a, b) => a - b)
      for (let q = 0; q + 1 < xs.length; q += 2)
        for (
          let i = Math.max(0, Math.ceil((xs[q] - x0) / cell - 0.5));
          i <= Math.min(n - 1, Math.floor((xs[q + 1] - x0) / cell - 0.5));
          i++
        ) {
          raise(i, j, top)
          any = true
        }
    }
    // smaller than a cell: its middle cell
    if (!any) {
      let sx = 0,
        sz = 0
      for (let k = 0; k < m; k++) {
        sx += ring[2 * k]
        sz += ring[2 * k + 1]
      }
      raise(col(sx / m), row(sz / m), top)
    }
  }
  /** An up-facing triangle (a roof): cells whose centre it covers get its highest point. */
  function addTriangle(ax, ay, az, bx, by, bz, qx, qy, qz) {
    stats.triangles++
    const top = Math.max(ay, by, qy)
    const i0 = Math.max(0, col(Math.min(ax, bx, qx))),
      i1 = Math.min(n - 1, col(Math.max(ax, bx, qx)))
    const j0 = Math.max(0, row(Math.min(az, bz, qz))),
      j1 = Math.min(n - 1, row(Math.max(az, bz, qz)))
    if (i0 > i1 || j0 > j1) return
    if (i0 === i1 && j0 === j1) return raise(i0, j0, top)
    const d = (bz - qz) * (ax - qx) + (qx - bx) * (az - qz)
    if (!d) return
    let hit = false
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = x0 + (i + 0.5) * cell,
          z = z0 + (j + 0.5) * cell
        const u = ((bz - qz) * (x - qx) + (qx - bx) * (z - qz)) / d
        const v = ((qz - az) * (x - qx) + (ax - qx) * (z - qz)) / d
        if (u >= 0 && v >= 0 && u + v <= 1) {
          raise(i, j, top)
          hit = true
        }
      }
    if (!hit) raise(col((ax + bx + qx) / 3), row((az + bz + qz) / 3), top)
  }
  const at = (x, z) => {
    const i = col(x),
      j = row(z)
    return i < 0 || j < 0 || i >= n || j >= n ? -Infinity : h[j * n + i]
  }
  const inside = (x, z) => x >= x0 && z >= z0 && x < x0 + n * cell && z < z0 + n * cell
  /**
   * March from `from` (the thing) to `to` (the eye). Returns null when clear,
   * else { x, y, z, by: 'building' | 'ground', distance_m } of the first block
   * seen from the thing's side (the blocking point nearest the thing).
   */
  function blocked(from, to, { eyeGap = 6 } = {}) {
    const dx = to[0] - from[0],
      dy = to[1] - from[1],
      dz = to[2] - from[2]
    const L = Math.hypot(dx, dy, dz)
    if (L < eyeGap) return null
    const step = cell / 2
    let start = true
    for (let s = step; s < L - eyeGap; s += step) {
      const t = s / L
      const x = from[0] + dx * t,
        y = from[1] + dy * t,
        z = from[2] + dz * t
      const top = at(x, z)
      const ground = groundAt(x, z)
      const solid = y < top - 0.25
      if (start && solid) continue
      start = false
      if (solid) return { x, y, z, by: 'building', distance_m: Math.round(s) }
      if (y < ground - 0.5) return { x, y, z, by: 'ground', distance_m: Math.round(s) }
      if (y > maxTop && y > ground && dy >= 0) return null
    }
    return null
  }
  let maxTop = -Infinity
  return {
    addPolygon,
    addTriangle,
    at,
    inside,
    stats,
    /** Call after filling: the march ends early once the ray is above everything. */
    seal() {
      maxTop = -Infinity
      for (let k = 0; k < h.length; k++) if (h[k] > maxTop) maxTop = h[k]
      stats.max_top_m = Math.round(maxTop)
      return this
    },
    blocked,
    bounds: { x0, z0, x1: x0 + n * cell, z1: z0 + n * cell, cell },
  }
}
