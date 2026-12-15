// The planar water mirror sees only what the visible water shows. A world
// that knows where its water is (world.waterAreas(): rectangles on the water
// plane) lets the mirror pass cull with the reflected frustum cut down to the
// water in view (a portal): every point of the water plane that the main
// camera sees is seen by the mirror camera at the same place, so the mirror
// camera's screen box of the visible water, widened by the ripple offset of
// the water shader, bounds every mirror pixel the water samples.
// Measurements and limits: docs/draw-calls-20261214.md, section 9.
import { Frustum, Matrix4, Vector3, Vector4, WebGPUCoordinateSystem } from 'three'

/**
 * Rectangles [x0, z0, x1, z1] (in `step` cells) of the water inside `box`
 * ({ x0, z0, x1, z1 }, the same units as the rings) that is not covered by
 * land: rings are closed paths [x, z, x, z, ...] filled even-odd (outer rings
 * and their holes, as the London map's land). A cell is water when its centre
 * is, or when a land edge passes through it (so water narrower than a cell is
 * kept); then the water grows by `grow` cells.
 * Rows of cells are joined into runs, and runs with the same ends in
 * consecutive rows into one rectangle.
 */
export function waterRects(rings, box, step = 20, grow = 1) {
  const nx = Math.max(1, Math.ceil((box.x1 - box.x0) / step)),
    nz = Math.max(1, Math.ceil((box.z1 - box.z0) / step))
  const wet = new Uint8Array(nx * nz)
  const xs = []
  for (let j = 0; j < nz; j++) {
    const z = box.z0 + (j + 0.5) * step
    xs.length = 0
    for (const r of rings)
      for (let i = 0, n = r.length; i < n; i += 2) {
        const k = (i + 2) % n
        const az = r[i + 1],
          bz = r[k + 1]
        if (az > z === bz > z) continue
        xs.push(r[i] + ((z - az) / (bz - az)) * (r[k] - r[i]))
      }
    xs.sort((a, b) => a - b)
    // Land between crossings 0-1, 2-3, ... (even-odd); water elsewhere.
    let c = 0
    for (let i = 0; i < nx; i++) {
      const x = box.x0 + (i + 0.5) * step
      while (c < xs.length && xs[c] <= x) c++
      if (!(c & 1)) wet[j * nx + i] = 1
    }
  }
  // Every cell a land edge passes through holds some water (or a boundary): wet.
  for (const r of rings)
    for (let i = 0, n = r.length; i < n; i += 2) {
      const k = (i + 2) % n
      const len = Math.hypot(r[k] - r[i], r[k + 1] - r[i + 1])
      const steps = Math.max(1, Math.ceil((2 * len) / step))
      for (let t = 0; t <= steps; t++) {
        const ci = Math.floor((r[i] + ((r[k] - r[i]) * t) / steps - box.x0) / step),
          cj = Math.floor((r[i + 1] + ((r[k + 1] - r[i + 1]) * t) / steps - box.z0) / step)
        if (ci >= 0 && ci < nx && cj >= 0 && cj < nz) wet[cj * nx + ci] = 1
      }
    }
  let grown = wet
  for (let g = 0; g < grow; g++) {
    const next = grown.slice()
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++)
        if (grown[j * nx + i])
          for (let dj = -1; dj <= 1; dj++)
            for (let di = -1; di <= 1; di++) {
              const a = i + di,
                b = j + dj
              if (a >= 0 && a < nx && b >= 0 && b < nz) next[b * nx + a] = 1
            }
    grown = next
  }
  // Runs along each row; a run with the same ends as one in the row above extends it.
  const out = []
  let open = new Map()
  for (let j = 0; j < nz; j++) {
    const next = new Map()
    let i = 0
    while (i < nx) {
      if (!grown[j * nx + i]) {
        i++
        continue
      }
      const a = i
      while (i < nx && grown[j * nx + i]) i++
      const key = a * 65536 + i
      const z1 = Math.min(box.z1, box.z0 + (j + 1) * step)
      const r = open.get(key)
      if (r) r[3] = z1
      else out.push([box.x0 + a * step, box.z0 + j * step, Math.min(box.x1, box.x0 + i * step), z1])
      next.set(key, r ?? out[out.length - 1])
    }
    open = next
  }
  return out
}

const frustum = new Frustum()
const h = new Vector4()

// Sutherland-Hodgman: the polygon's part on the positive side of each plane.
function clip(points, planes) {
  let poly = points
  for (const p of planes) {
    if (!poly.length) break
    const out = []
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i],
        b = poly[(i + 1) % poly.length]
      const da = p.distanceToPoint(a),
        db = p.distanceToPoint(b)
      if (da >= 0) out.push(a)
      if (da >= 0 !== db >= 0) out.push(a.clone().lerp(b, da / (da - db)))
    }
    poly = out
  }
  return poly
}

/** NDC margin of the mirror lookup, [x, y] (see mirrorPortal). */
export const MARGIN = [0.08, 0.4]

/** Cells per side of the portal's screen mask. */
export const MASK = 32

/**
 * The mirror pass's portal: where on the mirror camera's screen the visible
 * water is. areas: [x0, z0, x1, z1] rectangles on the plane y = surface (world
 * units); mainVP: the main camera's view-projection (WebGPU clip, as
 * gpu-mesh.js culls with); mirrorVP: the mirror camera's. Each water
 * rectangle is clipped to the main frustum, projected by the mirror camera,
 * and its screen box, widened by `margin` ([x, y] NDC on each side), is set in
 * a MASK x MASK grid. The water shader (gpu-ocean.js, waterFrag) moves its
 * mirror lookup by n x (.038, .125) of the texture by day (river .013, .059)
 * and (.019 n.x, .24 n.y + .071 n.x) at night, with |n| under about 0.5 (the
 * octaves of waves() sum to 0.97, centred): at most 0.13 NDC in y by day and
 * 0.31 at night, 0.04 in x. The default margin is the night one with room
 * (the look can change to night at any instant: sun-sky.js).
 * Returns { vp, box, visible(sphere) } where vp is mirrorVP with its screen cut
 * to the box of all water (a Frustum for the renderer's culling paths) and
 * visible(sphere) is false when the sphere's screen box (mirror camera) meets
 * no water cell; { empty: true } when no water is in view; null when a point
 * falls behind the mirror camera (no cut). out: optional, gets `raw` (the
 * water's box before the margin) and `cells` (water cells set).
 */
export function mirrorPortal(areas, surface, mainVP, mirrorVP, { margin = MARGIN, out = null } = {}) {
  frustum.setFromProjectionMatrix(mainVP, WebGPUCoordinateSystem)
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity,
    polygons = 0
  const mask = new Uint8Array(MASK * MASK)
  const cell = (v) => Math.min(MASK - 1, Math.max(0, Math.floor(((v + 1) / 2) * MASK)))
  const fill = (a, b, c, d) => {
    for (let j = cell(b); j <= cell(d); j++) for (let i = cell(a); i <= cell(c); i++) mask[j * MASK + i] = 1
  }
  for (const [a, b, c, d] of areas) {
    const poly = clip(
      [new Vector3(a, surface, b), new Vector3(c, surface, b), new Vector3(c, surface, d), new Vector3(a, surface, d)],
      frustum.planes,
    )
    if (!poly.length) continue
    polygons++
    let px0 = Infinity,
      py0 = Infinity,
      px1 = -Infinity,
      py1 = -Infinity
    for (const p of poly) {
      h.set(p.x, p.y, p.z, 1).applyMatrix4(mirrorVP)
      if (!(h.w > 1e-6)) return null
      const x = h.x / h.w,
        y = h.y / h.w
      px0 = Math.min(px0, x)
      px1 = Math.max(px1, x)
      py0 = Math.min(py0, y)
      py1 = Math.max(py1, y)
    }
    x0 = Math.min(x0, px0)
    x1 = Math.max(x1, px1)
    y0 = Math.min(y0, py0)
    y1 = Math.max(y1, py1)
    fill(px0 - margin[0], py0 - margin[1], px1 + margin[0], py1 + margin[1])
  }
  if (!polygons) return { empty: true }
  if (out) {
    out.raw = [x0, y0, x1, y1]
    out.cells = mask.reduce((t, v) => t + v, 0)
  }
  x0 = Math.max(-1, x0 - margin[0])
  x1 = Math.min(1, x1 + margin[0])
  y0 = Math.max(-1, y0 - margin[1])
  y1 = Math.min(1, y1 + margin[1])
  if (x1 <= x0 || y1 <= y0) return { empty: true }
  // Clip-space scale and shift: [x0, x1] x [y0, y1] onto [-1, 1]^2.
  const ax = 2 / (x1 - x0),
    bx = -(x0 + x1) / (x1 - x0),
    ay = 2 / (y1 - y0),
    by = -(y0 + y1) / (y1 - y0)
  const S = new Matrix4().set(ax, 0, 0, bx, 0, ay, 0, by, 0, 0, 1, 0, 0, 0, 0, 1)
  const e = mirrorVP.elements
  // The screen box of a sphere: its centre projected, widened by the radius at
  // its nearest depth (w - r); a sphere reaching the camera's plane is kept.
  const sx = Math.hypot(e[0], e[4], e[8]),
    sy = Math.hypot(e[1], e[5], e[9])
  function visible(sphere) {
    const c = sphere.center,
      r = sphere.radius
    h.set(c.x, c.y, c.z, 1).applyMatrix4(mirrorVP)
    const near = h.w - r
    if (!(near > 1e-6)) return true
    const x = h.x / h.w,
      y = h.y / h.w,
      rx = (r * sx) / near + Math.abs(x) * (r / near),
      ry = (r * sy) / near + Math.abs(y) * (r / near)
    if (x + rx < -1 || x - rx > 1 || y + ry < -1 || y - ry > 1) return false
    for (let j = cell(y - ry); j <= cell(y + ry); j++)
      for (let i = cell(x - rx); i <= cell(x + rx); i++) if (mask[j * MASK + i]) return true
    return false
  }
  return { vp: S.multiply(mirrorVP), box: [x0, y0, x1, y1], polygons, visible }
}
