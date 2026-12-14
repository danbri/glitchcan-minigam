// Illustrative tree forms for evocative nature regions, authored as signed
// distance fields after Drift's broadleaf crown (src/expedition/scene.wgsl,
// treesSDF: three smoothly joined spheres, a lump term and leaf-clump noise
// near the skin) with a woodland form, a conifer and a shrub added. Each form
// is baked once to meshes at three levels of detail (sdf-mesh.js) and a
// fourth, far proxy (a 40-triangle ellipsoid fitted to the coarse bake's
// crown); the GPU draws instances of these and never evaluates the field.
// Lower levels are baked from the same field with less noise (a low-pass).
// Forms stand at the origin on y = 0, in metres, at a nominal height `h`.
// Docs: docs/sdf-nature-20261214.md
import { BufferGeometry, Float32BufferAttribute, Uint32BufferAttribute, Color } from 'three'
import { meshSDF } from '../engine/sdf-mesh.js'

const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}
// Segment a-b of radius r (a, b on the y axis allowed via vectors).
function segment(x, y, z, ax, ay, az, bx, by, bz) {
  const px = x - ax,
    py = y - ay,
    pz = z - az,
    dx = bx - ax,
    dy = by - ay,
    dz = bz - az
  const t = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)))
  return Math.hypot(px - dx * t, py - dy * t, pz - dz * t)
}
// Smooth value noise in 3D, 0..1, from an integer hash (deterministic).
function hash3(i, j, k, s) {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(k, 2147483647) ^ Math.imul(s, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
export function noise3(x, y, z, s = 0) {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z)
  const fx = x - i,
    fy = y - j,
    fz = z - k
  const u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy),
    w = fz * fz * (3 - 2 * fz)
  const l = (a, b, t) => a + (b - a) * t
  const c = (di, dj, dk) => hash3(i + di, j + dj, k + dk, s)
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v),
    w,
  )
}

/**
 * The form families. Each: a field (x, y, z, detail, ph) -> [distance, part]
 * with part 0 crown and 1 wood; a box; a nominal height; colours.
 * detail 0..1 scales the noise terms (1 for the nearest bake).
 */
const broadleaf = (R, th, ex) => (x, y, z, detail, ph, grow = 0) => {
  // Drift sp 0: crown centre at th + R 0.85 ex.
  const cy = th + R * 0.85 * ex
  const ex_ = x,
    ey = y - cy,
    ez = z
  const crown = (Math.hypot(ex_ / R, ey / (R * 0.82 * ex), ez / R) - 1) * R * 0.82 * Math.min(1, ex)
  const crown2 = Math.hypot(ex_ - R * 0.25, ey - R * 0.55 * ex, ez + R * 0.15) - R * 0.62
  const crown3 = Math.hypot(ex_ + R * 0.35, ey - R * 0.2 * ex, ez - R * 0.3) - R * 0.55
  const lump = Math.sin(ex_ * 1.6 + ph) * Math.sin(ey * 1.9) * Math.sin(ez * 1.7 - ph) * 0.22 * (0.4 + 0.6 * detail)
  let cd = (smin(smin(crown, crown2, R * 0.45), crown3, R * 0.4) + lump) * 0.8
  if (detail > 0 && cd < 1.6) {
    const n1 = noise3(ex_ * 0.8 + ph, ey * 0.8, ez * 0.8, 311)
    const n2 = noise3(ex_ * 2.4 + ph, ey * 2.4, ez * 2.4, 312)
    cd = (cd + (n1 - 0.5) * 1.0 * detail + (n2 - 0.5) * 0.45 * detail * detail) * 0.72
  }
  const trunk = Math.max(Math.hypot(x, z) - (0.22 + 0.06 * R) - grow, y - th - 0.45 * R)
  return trunk < cd ? [trunk, 1] : [cd, 0]
}
const conifer = (R, H) => (x, y, z, detail, ph, grow = 0) => {
  // Stacked tiers: cones that overlap, each with a soft rim.
  let d = 1e9
  const r = Math.hypot(x, z),
    a = Math.atan2(z, x)
  for (let t = 0; t < 4; t++) {
    const base = H * (0.22 + 0.17 * t),
      top = base + H * 0.34,
      rad = R * (1 - 0.2 * t)
    const k = (top - y) / (top - base)
    const cone = Math.max(r - rad * Math.max(0, Math.min(1, k)) * (1 + 0.08 * Math.sin(a * 7 + ph + t) * detail), base - y, y - top)
    d = smin(d, cone * 0.75, 0.6)
  }
  if (detail > 0 && d < 1) d += (noise3(x * 1.7 + ph, y * 1.7, z * 1.7, 41) - 0.5) * 0.5 * detail
  const trunk = Math.max(r - 0.18 - 0.02 * H - grow, y - H * 0.5)
  return trunk < d ? [trunk, 1] : [d, 0]
}
const shrub = (R) => (x, y, z, detail, ph) => {
  let d = 1e9
  for (let k = 0; k < 4; k++) {
    const a = ph + k * 1.9,
      o = k ? R * 0.55 : 0
    d = smin(d, Math.hypot((x - Math.cos(a) * o) / 1, (y - R * (0.5 - 0.08 * k)) / 0.7, (z - Math.sin(a) * o) / 1) * 0.7 - R * (k ? 0.6 : 0.8), R * 0.5)
  }
  d += Math.sin(x * 3 + ph) * Math.sin(z * 3) * 0.08 * detail
  if (detail > 0 && d < 0.6) d += (noise3(x * 2.2 + ph, y * 2.2, z * 2.2, 51) - 0.5) * 0.35 * detail
  return [Math.max(d, -y - 0.05), 0]
}

// Palette in display (sRGB) hex, as Drift's: deep shade, mid leaf, sunlit top.
const hex = (h) => new Color(h).convertSRGBToLinear().toArray()
export const FORMS = [
  { name: 'broad-a', family: 'broad', field: broadleaf(4, 3.6, 1.05), box: [-6, -0.2, -6, 6, 13, 6], height: 11.6, ph: 0.7, leaf: ['#2f4a26', '#5d7f36', '#b9c56a'] },
  { name: 'broad-b', family: 'broad', field: broadleaf(3.4, 3.0, 1.25), box: [-5.4, -0.2, -5.4, 5.4, 12.5, 5.4], height: 11.3, ph: 2.9, leaf: ['#2b4528', '#4f7a3d', '#a9c46e'] },
  { name: 'wood-a', family: 'wood', field: broadleaf(2.6, 5.2, 1.6), box: [-4.4, -0.2, -4.4, 4.4, 14.5, 4.4], height: 13.9, ph: 1.4, leaf: ['#25402a', '#3f6a3a', '#93b764'] },
  { name: 'wood-b', family: 'wood', field: broadleaf(2.9, 4.4, 1.4), box: [-4.8, -0.2, -4.8, 4.8, 14, 4.8], height: 13.2, ph: 4.1, leaf: ['#2a3f22', '#566f2f', '#c2b85c'] },
  { name: 'conifer', family: 'conifer', field: conifer(2.8, 14), box: [-3.6, -0.2, -3.6, 3.6, 14.4, 3.6], height: 14, ph: 0.3, leaf: ['#1b3227', '#2d4f3a', '#6b8f5a'] },
  { name: 'shrub-a', family: 'shrub', field: shrub(1.3), box: [-2.6, -0.2, -2.6, 2.6, 2.4, 2.6], height: 2.1, ph: 0.9, leaf: ['#34472a', '#62783a', '#a5ae5e'] },
  { name: 'shrub-b', family: 'shrub', field: shrub(1.1), box: [-2.3, -0.2, -2.3, 2.3, 2.1, 2.3], height: 1.8, ph: 3.3, leaf: ['#3a4527', '#727b39', '#c3b465'] },
]
export const FORM_INDEX = Object.fromEntries(FORMS.map((f, i) => [f.name, i]))

// Levels of detail: grid cells along the longest side, and noise detail.
// Thin parts (trunks) grow by a part of a cell (grow) at the coarse levels so
// that a trunk stays visible where it is thinner than the grid, and the whole
// form dilates by a part of a cell (dilate) so thin tiers (the conifer's) do
// not fall between samples.
export const LEVELS = [
  { cells: 32, detail: 1, grow: 0, dilate: 0 },
  { cells: 14, detail: 0.35, grow: 0.15, dilate: 0.12 },
  { cells: 6, detail: 0, grow: 0.5, dilate: 0.33 },
  { proxy: true },
]

const bark = hex('#7a6a58')
function colourer(form) {
  const [shade, mid, top] = form.leaf.map(hex)
  const H = form.height
  return (p, n, occ, forcePart) => {
    const part = forcePart ?? form.field(p[0], p[1], p[2], 0, form.ph)[1]
    if (part === 1) return bark.map((c) => c * (0.7 + 0.3 * occ))
    // Height in the crown and facing the sky: shade below, warm light above.
    const up = 0.5 + 0.5 * n[1]
    const t = Math.min(1, Math.max(0, (p[1] / H) * 0.6 + up * 0.55 - 0.15))
    const mix = (a, b, s) => a.map((v, i) => v + (b[i] - v) * s)
    const base = t < 0.5 ? mix(shade, mid, t * 2) : mix(mid, top, (t - 0.5) * 2)
    // A faint speckle of lighter leaves, fixed in the bake.
    const fleck = 0.9 + 0.2 * noise3(p[0] * 1.3, p[1] * 1.3, p[2] * 1.3, 7)
    const ao = 0.5 + 0.5 * occ
    return base.map((c) => c * ao * fleck)
  }
}

// The far proxy: an ellipsoid (8 segments, 4 rings) on the coarse bake's
// crown bounds, coloured by height and facing like the bakes. Surface nets
// below about 6 cells lose whole forms, so the far level is fitted instead.
function proxy(form) {
  const coarse = bakeForm(form, 2)
  const P = coarse.positions
  let y0 = Infinity,
    y1 = -Infinity,
    r = 0
  for (let i = 0; i < P.length; i += 3) y1 = Math.max(y1, P[i + 1])
  const base = form.family === 'shrub' ? 0 : 0.3 * y1
  for (let i = 0; i < P.length; i += 3)
    if (P[i + 1] >= base) {
      y0 = Math.min(y0, P[i + 1])
      r = Math.max(r, Math.hypot(P[i], P[i + 2]))
    }
  const cy = (y0 + y1) / 2,
    ry = (y1 - y0) / 2,
    rr = r * 0.82
  const pos = [0, y1, 0],
    idx = []
  const rings = 4,
    seg = 8
  for (let k = 1; k < rings; k++) {
    const t = (Math.PI * k) / rings
    for (let j = 0; j < seg; j++) {
      const a = (2 * Math.PI * j) / seg
      pos.push(Math.sin(t) * Math.cos(a) * rr, cy + Math.cos(t) * ry, Math.sin(t) * Math.sin(a) * rr)
    }
  }
  pos.push(0, y0, 0)
  const last = pos.length / 3 - 1
  for (let j = 0; j < seg; j++) idx.push(0, 1 + ((j + 1) % seg), 1 + j)
  for (let k = 0; k < rings - 2; k++)
    for (let j = 0; j < seg; j++) {
      const a = 1 + k * seg + j,
        b = 1 + k * seg + ((j + 1) % seg),
        c = a + seg,
        d = b + seg
      idx.push(a, b, c, b, d, c)
    }
  for (let j = 0; j < seg; j++) idx.push(last, 1 + (rings - 2) * seg + j, 1 + (rings - 2) * seg + ((j + 1) % seg))
  const positions = new Float32Array(pos)
  const n = positions.length / 3
  const normals = new Float32Array(n * 3),
    colors = new Float32Array(n * 3)
  const paint = colourer(form)
  for (let v = 0; v < n; v++) {
    const x = positions[3 * v] / rr,
      y = (positions[3 * v + 1] - cy) / ry,
      z = positions[3 * v + 2] / rr
    const l = Math.hypot(x, y, z) || 1
    normals.set([x / l, y / l, z / l], 3 * v)
    colors.set(paint([0, positions[3 * v + 1], 0], [x / l, y / l, z / l], 0.85, 0), 3 * v)
  }
  return { positions, normals, colors, indices: new Uint32Array(idx), cell: rr }
}

/** Bake one form at one level: plain arrays (for tests and workers). */
export function bakeForm(form, level) {
  if (LEVELS[level].proxy) return proxy(form)
  const { detail, grow, dilate } = LEVELS[level]
  // Shrubs are small: fewer cells keep their cost in line with their size.
  const cells = Math.max(4, Math.round(LEVELS[level].cells * (form.family === 'shrub' ? 0.6 : 1)))
  const step = Math.max(form.box[3] - form.box[0], form.box[4] - form.box[1], form.box[5] - form.box[2]) / cells
  const f = (x, y, z) => form.field(x, y, z, detail, form.ph, grow * step)[0] - dilate * step
  return meshSDF(f, form.box, cells, { color: colourer(form), occlusion: level === 0 ? 0.6 : level === 1 ? 0.9 : 0 })
}

/** three.js geometry of a bake. */
export function formGeometry(bake) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(bake.positions, 3))
  g.setAttribute('normal', new Float32BufferAttribute(bake.normals, 3))
  g.setAttribute('color', new Float32BufferAttribute(bake.colors, 3))
  g.setIndex(new Uint32BufferAttribute(bake.indices, 1))
  g.computeBoundingSphere()
  return g
}
