// Tree placement for evocative nature regions, from OpenStreetMap green areas
// (public/moglob/greens.json, built by scripts/build-greens.mjs). The data say
// WHERE there are parks, woods and scrub; the trees in them are illustrative
// forms (nature-forms.js), placed on a jittered lattice by a hash, so the same
// data always give the same trees. No tree inventory is read.
// Docs: docs/sdf-nature-20261214.md
import { FORM_INDEX } from './nature-forms.js'

/**
 * Planting rules per OSM kind, in priority order: a point that falls in a
 * kind of higher priority (lower index) is left to that kind.
 *   spacing  lattice step in metres; keep  probability a lattice point gets a tree
 *   clump    metres of the open-and-clumped pattern (parks: lawns between groves)
 *   edge     metres from the boundary where trees are kept (parks: edge belts)
 *   forms    [form name, weight]; height [min, max] metres
 */
export const PLANTING = {
  'natural=wood': { spacing: 6.5, keep: 0.9, forms: [['wood-a', 4], ['wood-b', 3], ['broad-b', 2], ['conifer', 1]], height: [11, 21] },
  'landuse=forest': { spacing: 6, keep: 0.9, forms: [['conifer', 4], ['wood-a', 3], ['wood-b', 2]], height: [12, 22] },
  'natural=scrub': { spacing: 3.6, keep: 0.75, forms: [['shrub-a', 1], ['shrub-b', 1]], height: [1.2, 3.2] },
  'leisure=park': { spacing: 13, keep: 0.75, clump: 70, open: 0.48, edge: 14, forms: [['broad-a', 5], ['broad-b', 4], ['wood-a', 1], ['conifer', 0.5]], height: [9, 21] },
  'landuse=grass': { spacing: 20, keep: 0.22, forms: [['broad-a', 1], ['broad-b', 1]], height: [6, 13] },
}

/** Parse greens.json rows into rings in metres. */
export function parseGreens(doc) {
  return doc.greens.map(([kind, id, ring, holes]) => {
    const outer = Float64Array.from(ring, (v) => v / 10)
    const box = [Infinity, Infinity, -Infinity, -Infinity]
    for (let i = 0; i < outer.length; i += 2) {
      box[0] = Math.min(box[0], outer[i])
      box[1] = Math.min(box[1], outer[i + 1])
      box[2] = Math.max(box[2], outer[i])
      box[3] = Math.max(box[3], outer[i + 1])
    }
    return { kind: doc.kinds[kind], id, ring: outer, holes: (holes ?? []).map((h) => Float64Array.from(h, (v) => v / 10)), box }
  })
}

export function ringArea(r) {
  let a = 0
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) a += r[j] * r[i + 1] - r[i] * r[j + 1]
  return Math.abs(a) / 2
}
export function inRing(r, x, z) {
  let c = false
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const xi = r[i],
      zi = r[i + 1],
      xj = r[j],
      zj = r[j + 1]
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c
  }
  return c
}
export function inGreen(g, x, z) {
  if (x < g.box[0] || x > g.box[2] || z < g.box[1] || z > g.box[3]) return false
  return inRing(g.ring, x, z) && !g.holes.some((h) => inRing(h, x, z))
}
// Distance from a point to the outer ring.
function edgeDistance(r, x, z) {
  let best = Infinity
  for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
    const ax = r[j],
      az = r[j + 1],
      dx = r[i] - ax,
      dz = r[i + 1] - az
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t))
  }
  return best
}

// Deterministic hash of lattice coordinates and a channel, 0..1.
export function hash2(i, j, k) {
  let h = Math.imul(i | 0, 73856093) ^ Math.imul(j | 0, 19349663) ^ Math.imul(k | 0, 83492791)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  h = Math.imul(h ^ (h >>> 13), 3266489917)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function smooth2(x, z, k) {
  const i = Math.floor(x),
    j = Math.floor(z),
    fx = x - i,
    fz = z - j
  const u = fx * fx * (3 - 2 * fx),
    v = fz * fz * (3 - 2 * fz)
  const a = hash2(i, j, k),
    b = hash2(i + 1, j, k),
    c = hash2(i, j + 1, k),
    d = hash2(i + 1, j + 1, k)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}

/** Spatial index of rings by 250 m cells. */
function ringIndex(greens, size = 250) {
  const cells = new Map()
  greens.forEach((g, n) => {
    for (let i = Math.floor(g.box[0] / size); i <= Math.floor(g.box[2] / size); i++)
      for (let j = Math.floor(g.box[1] / size); j <= Math.floor(g.box[3] / size); j++) {
        const key = i + ',' + j
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(n)
      }
  })
  return (x, z) => cells.get(Math.floor(x / size) + ',' + Math.floor(z / size)) ?? []
}

/**
 * Place trees in the green areas. Returns typed arrays (one entry a tree):
 * x, z (frame metres), form (index into FORMS), height (m), yaw, tone (0..1)
 * and green (index of the ring that placed it).
 *   rules   PLANTING; only     optional predicate on a ring (for one place)
 *   clear   [[x, z, r], ...]: discs (frame metres) with no tree in them, from any ring (a placed scene's clearing,
 *           placed-scenes.js greens hole_m: the real wood round it is cleared too, not only its stand-in)
 */
export function placeTrees(greens, { rules = PLANTING, only = null, max = 200_000, clear = [] } = {}) {
  const kinds = Object.keys(rules)
  const rank = (g) => kinds.indexOf(g.kind)
  const near = ringIndex(greens)
  const out = { x: [], z: [], form: [], height: [], yaw: [], tone: [], green: [] }
  const seen = new Set()
  greens.forEach((g, n) => {
    const rule = rules[g.kind]
    if (!rule || (only && !only(g))) return
    const k = rank(g),
      s = rule.spacing
    const forms = rule.forms.map(([name, w]) => [FORM_INDEX[name], w])
    const total = forms.reduce((t, [, w]) => t + w, 0)
    for (let i = Math.floor(g.box[0] / s); i <= Math.ceil(g.box[2] / s); i++)
      for (let j = Math.floor(g.box[1] / s); j <= Math.ceil(g.box[3] / s); j++) {
        if (out.x.length >= max) return
        // One lattice per kind, in global coordinates: overlapping rings of a
        // kind share points, and the dedupe key keeps one tree per point.
        const key = k * 1e12 + i * 1e6 + j
        if (seen.has(key)) continue
        const x = (i + 0.5 + (hash2(i, j, 1 + 8 * k) - 0.5) * 0.8) * s
        const z = (j + 0.5 + (hash2(i, j, 2 + 8 * k) - 0.5) * 0.8) * s
        if (!inGreen(g, x, z)) continue
        seen.add(key)
        if (clear.some(([cx, cz, r]) => (x - cx) ** 2 + (z - cz) ** 2 < r * r)) continue
        if (hash2(i, j, 3 + 8 * k) > rule.keep) continue
        if (rule.clump) {
          const open = smooth2(x / rule.clump, z / rule.clump, 17)
          const edge = rule.edge && edgeDistance(g.ring, x, z) < rule.edge
          if (open < rule.open && !edge) continue
        }
        // Left to a kind of higher priority (a wood inside a park).
        if (near(x, z).some((m) => m !== n && rank(greens[m]) >= 0 && rank(greens[m]) < k && inGreen(greens[m], x, z))) continue
        let pick = hash2(i, j, 4 + 8 * k) * total,
          form = forms[0][0]
        for (const [f, w] of forms) {
          form = f
          if ((pick -= w) < 0) break
        }
        const [h0, h1] = rule.height
        out.x.push(x)
        out.z.push(z)
        out.form.push(form)
        out.height.push(h0 + (h1 - h0) * hash2(i, j, 5 + 8 * k))
        out.yaw.push(hash2(i, j, 6 + 8 * k) * Math.PI * 2)
        out.tone.push(hash2(i, j, 7 + 8 * k))
        out.green.push(n)
      }
  })
  return {
    count: out.x.length,
    x: Float64Array.from(out.x),
    z: Float64Array.from(out.z),
    form: Uint8Array.from(out.form),
    height: Float32Array.from(out.height),
    yaw: Float32Array.from(out.yaw),
    tone: Float32Array.from(out.tone),
    green: Uint32Array.from(out.green),
  }
}

/** OSM ways of the first places, checked against the data (docs/sdf-nature-20261214.md). */
export const NAMED_GREENS = {
  'Greenwich Park': 'w4483968',
  'Mudchute Park': 'w21365057',
  'Island Gardens': 'w4358991',
}
