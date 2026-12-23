// Bakes the muscles, tendons and fascia of Ana as distance fields: node scripts/layers/body-muscles-bake.mjs [out.bin]
// Source: BodyParts3D 4.0 (docs/studies/picture-house/heath-body.bin, CC BY 4.0), her own shape by muscle-shape.mjs. The broad back muscle is ours: the source has none.
// Right side only; the left side is its mirror. Record: docs/people-body/body-sdf.md, "Muscles and tendons".
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { boneIndex } from '../../src/engine/characters/layer-rig.js'
import { FOLLOWS, LEAN, headBones, muscles, ownLimb, stiff } from './body-muscles.mjs'
import { openField } from './muscle-shape.mjs'
import { toTriangle, windingOf } from './muscle-voxels.mjs'
import { rounded } from './round-mesh.mjs'
import { bodies } from './body-fit.mjs'
const { min, max, floor, ceil, hypot, abs, round, exp } = Math, XYZ = [0, 1, 2], root = new URL('../../', import.meta.url)
const smooth = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const H = 0.002, SIDE = 8, BAND = 0.006, REACH = 0.010, SWELL = 0.0006, GHOST = 6

// ---------- groups. The source has no names; the groups are our reading of place and shape. domain: the bones that a group can follow (FOLLOWS).
const N = (s) => s.split(' ').map(Number)
export const GROUPS = [
  { name: 'neck', domain: 'trunk', parts: N('311 315 317 325 328 331 339 341 349 350 355 357 358 364 365 366 367 369 370') },
  { name: 'shoulder', domain: 'arm', parts: N('192 194 295 233 264 273 277 280 283') },
  { name: 'chest', domain: 'trunk', parts: N('169 171 178 182 184 186 188') },
  { name: 'upper back', domain: 'trunk', parts: N('309 319 322 333 335 337 343 345 347 351 353 360') },
  { name: 'broad back', domain: 'trunk', parts: [], ours: true },
  { name: 'abdomen', domain: 'trunk', parts: N('175 313') },
  { name: 'upper arm front', domain: 'arm', parts: N('211 229 293') },
  { name: 'upper arm back', domain: 'arm', parts: N('208 214 216') },
  { name: 'forearm', domain: 'arm', rest: (b) => b.lo[1] >= 0.83 || b.hi[1] > 0.9 },
  { name: 'hand', domain: 'arm', rest: () => true },
  { name: 'seat', domain: 'leg', parts: N('102 105 108 110 112 122 124 126 129 140 152') },
  { name: 'thigh front', domain: 'leg', parts: N('116 138 142 144 158 160 162') },
  { name: 'thigh inner', domain: 'leg', parts: N('68 70 72 74 114') },
  { name: 'thigh back', domain: 'leg', parts: N('56 146 148 164') },
  { name: 'calf', domain: 'leg', parts: N('54 60 76 134 136 150 156') },
  { name: 'shin', domain: 'leg', parts: N('78 82 87 90 92 98 100 154') },
  { name: 'foot', domain: 'leg', rest: () => true },
  { name: 'sinew arm', domain: 'arm', sinew: true }, { name: 'sinew leg', domain: 'leg', sinew: true }, { name: 'sinew trunk', domain: 'trunk', sinew: true },
]
const at = (n) => GROUPS.findIndex((g) => g.name === n), SINEW = { arm: at('sinew arm'), leg: at('sinew leg'), trunk: at('sinew trunk') }, WIDE = at('broad back')
const box = (p) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < p.length; i++) { lo[i % 3] = min(lo[i % 3], p[i]); hi[i % 3] = max(hi[i % 3], p[i]) } return { lo, hi } }
const LOW_FORE = 0.935, LOW_SHIN = 0.20
muscles.forEach((m) => {
  if (m.kind !== 'sinew' && ['seat', 'thigh front', 'thigh inner', 'thigh back'].some((g) => GROUPS[at(g)].parts.includes(m.n))) Object.assign(m, rounded(m)) // the source has flat faces of 20 to 40 mm there
  m.box = box(m.points); const own = GROUPS.findIndex((g) => g.parts?.includes(m.n)), domain = m.group === 'arm' ? 'arm' : m.group === 'leg' ? 'leg' : 'trunk'
  m.to = m.kind === 'sinew' ? SINEW[m.n === 173 ? 'trunk' : domain] : own >= 0 ? own : domain === 'arm' ? (GROUPS[at('forearm')].rest(m.box) ? at('forearm') : at('hand')) : domain === 'leg' ? at('foot') : at('upper back')
  // the abdominal wall of the source is a thin double sheet; a real one is 10 mm thick or more
  m.swell = m.n === 175 || m.n === 173 ? 0.004 : m.kind === 'sinew' ? (m.box.hi[1] < 0.2 || (domain === 'arm' && m.box.hi[1] < 0.95) ? 0.0014 : 0.0008) : // the thin tendons of hand and foot break in cells of 2 mm
     m.to === at('upper back') || m.to === at('neck') ? 0.0013 : SWELL
  // the flesh of each muscle ends at its own height; from there on it is a tendon
  m.end = (((m.n * 0.618034) % 1) - 0.5) * 0.05
})

/** Height where the flesh of a part ends and its tendon begins, or -1: no border here. It is not level: tongues and slopes, and short teeth as the ends of bundles of fibres. Our own heights, from the general form of these muscles. */
const teeth = (x, z) => 0.0022 * Math.sin(760 * z + 310 * x) + 0.0015 * Math.sin(1330 * x - 540 * z)
function fleshEnd(group, m, x, z) {
  const out = z - 0.104 // from the middle of the front of the thigh, outwards
  if (group === 'thigh front') {
    if (m.n === 116) return -1
    if (m.n === 144) return 0.47 + teeth(x, z) // the long thin muscle to the inner side of the shin
    if (m.n === 142) return 0.588 + 0.9 * abs(out) + teeth(x, z) // the middle one: a tongue of flesh
    return (m.n === 162 ? max(0.535, 0.598 + 1.1 * min(0, out)) : m.n === 160 ? max(0.565, 0.600 - 1.0 * max(0, out)) : 0.60) + teeth(x, z) // the inner one goes lowest, the outer one ends higher
  }
  if (group === 'calf') return LOW_SHIN + 0.034 - 1.1 * min(0.045, abs(z - 0.084)) + 0.6 * m.end + teeth(x, z)
  if (group === 'shin') return LOW_SHIN + 1.6 * m.end + 2 * teeth(x, z)
  return group === 'forearm' ? LOW_FORE + m.end + 2 * teeth(x, z) : -1
}

// ---------- the broad back muscle (latissimus), ours: a sheet under the skin of the back from spine, pelvis crest and lower ribs, and a band to the front of the arm bone
const suit = openField(process.env.SUIT ?? new URL('public/characters/ana-suit.bin', root), 'suit'), skin = (x, y, z) => { const a = suit.at([x, y, z]), b = suit.at([x, y, -z]); return (a + b + Math.sqrt((a - b) ** 2 + 4e-6)) / 2 } // the smaller side, no crease
const BAND_LINE = [[-0.045, 1.300, 0.112, 0.012], [-0.030, 1.322, 0.156, 0.0095], [-0.006, 1.333, 0.177, 0.0055]]
const cone = (x, y, z, a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], p = [x - a[0], y - a[1], z - a[2]], t = max(0, min(1, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2))); return hypot(p[0] - t * d[0], p[1] - t * d[1], p[2] - t * d[2]) - a[3] - t * (b[3] - a[3]) }
const softMin = (a, b, k) => { const h = max(0, k - abs(a - b)) / k; return min(a, b) - (h * h * k) / 4 }
/** -> [distance to the muscle, distance to its broad tendon at the spine and pelvis]. */
function broadBack(x, y, z) {
  if (x > 0.03 || y < 0.95 || y > 1.37 || z < -0.004 || z > 0.2) return [9, 9]
  const upper = 1.262 + 0.06 * smooth(0.03, 0.14, z), lateral = -0.018 + 0.012 * smooth(1.06, 1.3, y), crest = 0.968 + 0.080 * smooth(0, 0.085, z) // the broad tendon ends as a V on the sacrum, the flesh on the crest of the pelvis
  const outline = max(y - upper, x - lateral, crest - y, -0.0012 - z, z - 0.150 - 0.012 * smooth(1.1, 1.27, y)), split = (z - 0.018 - 0.075 * smooth(1.235, 1.055, y)) * 0.8
  const depth = -skin(x, y, z), thick = 0.0035 * smooth(0.012, -0.012, outline + 0.012) + 0.0016, sheet = max(abs(depth - 0.0055 - 0.0035) - thick, outline)
  const arm = min(cone(x, y, z, BAND_LINE[0], BAND_LINE[1]), cone(x, y, z, BAND_LINE[1], BAND_LINE[2]))
  return [softMin(max(sheet, -split), max(arm, -depth + 0.005), 0.014), max(abs(depth - 0.0055 - 0.002) - 0.0016, outline, split)]
}

/** The tendon plate of the hood muscle at the spine between the shoulder blades, a long oval; the source has a hole there. -> [distance to the plate, distance to the room that the muscles leave for it]. */
function plate(x, y, z) {
  if (x > 0.03 || abs(y - 1.362) > 0.05 || abs(z) > 0.035) return [9, 9]
  const outline = ((abs(y - 1.362) / 0.038) ** 1.6 + (abs(z) / 0.02) ** 1.6) ** 0.625 * 0.02 - 0.02, depth = -skin(x, y, z)
  return [max(abs(depth - 0.0085) - 0.0025, outline), max(outline, depth - 0.0105)]
}

// ---------- distances, slab by slab
const wb = windingOf(stiff.filter((b) => b.pair)), wo = windingOf(stiff.filter((b) => !b.pair)), middle = (m) => m.box.lo[2] < -0.004 && m.box.hi[2] > 0.004, wm = windingOf(muscles.filter((m) => !middle(m))), wc = windingOf(muscles.filter(middle))
const total = (X, Y, Z) => { const x = X + 1.3e-5, y = Y + 0.7e-5, z = Z + 1.1e-5; return wo(x, y, z) + wb(x, y, z) + (Z < 0.1 ? wb(x, y, -z) : 0) + wc(x, y, z) + wm(x, y, z) + wm(x, y, -z) }
const LO = [-0.208, -0.032, -0.016], SIZE = [28, 104, 21], bricks = GROUPS.map(() => []), volume = GROUPS.map(() => 0), G = GROUPS.length, ROWS = 6
const tris = muscles.flatMap((m, i) => Array.from({ length: m.triangles.length / 3 }, (_, t) => { const q = [0, 1, 2].map((k) => Array.from(m.points.subarray(3 * m.triangles[3 * t + k], 3 * m.triangles[3 * t + k] + 3))); return { i, near: toTriangle(q), lo: XYZ.map((r) => min(q[0][r], q[1][r], q[2][r])), hi: XYZ.map((r) => max(q[0][r], q[1][r], q[2][r])) } }))
const n = [SIZE[0] * SIDE + 1, ROWS * SIDE + 1 + 2 * GHOST, SIZE[2] * SIDE + 1], count = n[0] * n[1] * n[2], id = (x, y, z) => x + n[0] * (y + n[1] * z)
for (let slab = 0; slab < SIZE[1]; slab += ROWS) {
  const y0 = LO[1] + (slab * SIDE - GHOST) * H, P = (x, y, z) => [LO[0] + x * H, y0 + y * H, LO[2] + z * H]
  // for each node: the two nearest parts, and for each group its distance
  const d1 = new Float32Array(count).fill(9), d2 = new Float32Array(count).fill(9), who = new Int16Array(count).fill(-1), byGroup = GROUPS.map(() => null)
  for (const t of tris) {
    if (t.hi[1] < y0 - REACH || t.lo[1] > y0 + n[1] * H + REACH) continue; const m = muscles[t.i], a = XYZ.map((r) => max(0, ceil((t.lo[r] - REACH - (r === 1 ? y0 : LO[r])) / H))), b = XYZ.map((r) => min(n[r] - 1, floor((t.hi[r] + REACH - (r === 1 ? y0 : LO[r])) / H)))
    const g = (byGroup[m.to] ??= new Float32Array(count).fill(9))
    for (let z = a[2]; z <= b[2]; z++) for (let y = a[1]; y <= b[1]; y++) for (let x = a[0]; x <= b[0]; x++) { const d = t.near(LO[0] + x * H, y0 + y * H, LO[2] + z * H); if (d > REACH) continue; const j = id(x, y, z); if (d < g[j]) g[j] = d; if (t.i === who[j]) { if (d < d1[j]) d1[j] = d } else if (d < d1[j]) { d2[j] = d1[j]; d1[j] = d; who[j] = t.i } else if (d < d2[j]) d2[j] = d }
  }
  // flesh or not: every fourth node, then all nodes near a face
  const w = new Float32Array(count).fill(NaN), C = 4
  for (let z = 0; z < n[2]; z += C) for (let y = 0; y < n[1]; y += C) for (let x = 0; x < n[0]; x += C) { const [X, Y, Z] = P(x, y, z); w[id(x, y, z)] = suit.at([X, Y, Z]) > 0.012 && Y < 1.4 && Y > 0.9 && Z < 0.18 ? 0 : total(X, Y, Z) }
  const flat = new Uint8Array(count)
  for (let z = 0; z + C < n[2]; z += C) for (let y = 0; y + C < n[1]; y += C) for (let x = 0; x + C < n[0]; x += C) {
    let low = 9, high = -9, face = false, s = 0; for (let k = 0; k < 8; k++) { const v = w[id(x + C * (k & 1), y + C * ((k >> 1) & 1), z + C * (k >> 2))]; low = min(low, v); high = max(high, v); s += v / 8 }
    for (let k = 0; k <= C && !face; k++) for (let j = 0; j <= C && !face; j++) for (let i = 0; i <= C && !face; i++) face = d1[id(x + i, y + j, z + k)] < 2.2 * H
    for (let k = 0; k <= C; k++) for (let j = 0; j <= C; j++) for (let i = 0; i <= C; i++) { const q = id(x + i, y + j, z + k); if (face || (low < 0.65 && high > 0.35)) flat[q] = 1; else if (w[q] !== w[q]) w[q] = s }
  }
  for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) { const j = id(x, y, z); if (flat[j]) { const [X, Y, Z] = P(x, y, z); w[j] = total(X, Y, Z) } }
  // signed distance of all flesh, a little smoothed (not the tendons: they are thin), then of each group
  let body = new Float32Array(count).fill(0.012); for (let j = 0; j < count; j++) if (who[j] >= 0) body[j] = (w[j] > 0.5 ? -1 : 1) * min(d1[j], abs(w[j] - 0.5) * 0.012) - muscles[who[j]].swell
  const sharp = body.slice(); for (let round = 0; round < 3; round++) for (const s of [1, n[0], n[0] * n[1]]) { const next = body.slice(); for (let j = s; j < count - s; j++) if (who[j] >= 0 && (round < 1 || muscles[who[j]].n === 175)) next[j] = (body[j - s] + 2 * body[j] + body[j + s]) / 4; body = next }
  const field = GROUPS.map((g, i) => (byGroup[i] || g.sinew || i === WIDE ? new Float32Array(count).fill(BAND) : null))
  for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) {
    const j = id(x, y, z), [X, Y, Z] = P(x, y, z), m = muscles[who[j]], [wide, web] = broadBack(X, Y, Z), over = min(wide, web), [small, room] = plate(X, Y, Z)
    if (m) {
      const all = (m.kind === 'sinew' ? sharp : body)[j] + (m.kind === 'sinew' ? 0 : 0.0011 * exp(-(((d2[j] - d1[j]) / 0.0016) ** 2)) * (d2[j] < 8 ? 1 : 0)) // a small groove between two muscles
      for (let g = 0; g < G; g++) {
        const own = byGroup[g]?.[j]; if (own === undefined || own > 8) continue; let other = 9; for (let k = 0; k < G; k++) if (k !== g && byGroup[k]) other = min(other, byGroup[k][j])
        let v = max(all, min(BAND, (own - other) / 2)); if (over < 1 && g !== at('shoulder') && !(g === at('upper back') && m.n === 309)) v = max(v, -over)
        if (GROUPS[g].domain === 'trunk') v = max(v, -room)
        // the long tendons of hand and foot, and the tendon of the knee cap
        const low = fleshEnd(GROUPS[g].name, m, X, Z)
        if (Y > low + 0.03) { field[g][j] = min(field[g][j], v); continue }
        const cut = (low - Y) * 0.4, s = SINEW[GROUPS[g].domain]; field[g][j] = min(field[g][j], max(v, cut)); field[s][j] = min(field[s][j], max(v, -cut))
      }
    }
    if (small < BAND) field[SINEW.trunk][j] = min(field[SINEW.trunk][j], small)
    if (over < BAND) { field[WIDE][j] = min(field[WIDE][j], wide); field[SINEW.trunk][j] = min(field[SINEW.trunk][j], web) }
  }
  // nothing lies nearer to the skin of the body than 4 mm (muscle) or 2.5 mm (tendon); hands and feet have no skin here
  for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) { const j = id(x, y, z), [X, Y, Z] = P(x, y, z); if (Y < 0.1 || Y > 1.42 || (Z > 0.17 && Y < 0.885)) continue; const s = skin(X, Y, Z); if (s > -0.012) field.forEach((f, g) => { if (f) f[j] = min(BAND, -softMin(-f[j], -s - (GROUPS[g].sinew ? 0.0025 : 0.004), 0.002)) }) }
  field.forEach((f, g) => {
    if (!f) return; for (let j = 0; j < count; j++) if (f[j] < 0 && floor(j / n[0]) % n[1] >= GHOST && floor(j / n[0]) % n[1] < n[1] - 1 - GHOST && floor(j / n[0] / n[1]) * H + LO[2] >= 0) volume[g] += H ** 3
    for (let z = 0; z < SIZE[2]; z++) for (let y = 0; y < ROWS; y++) for (let x = 0; x < SIZE[0]; x++) {
      if (slab + y >= SIZE[1]) continue; const v = new Int8Array(729); let low = 9, high = -9
      for (let k = 0; k < 9; k++) for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const q = f[id(x * SIDE + i, y * SIDE + j + GHOST, z * SIDE + k)]; low = min(low, q); high = max(high, q); v[i + 9 * (j + 9 * k)] = round((127 * max(-BAND, min(BAND, q))) / BAND) }
      if (low < 0 && high > 0) bricks[g].push({ c: [x, slab + y, z], v })
    }
  })
  console.log('slab', slab, 'bricks', bricks.reduce((s, b) => s + b.length, 0))
}

// ---------- loose crumbs of less than 1 ml, where a thin part broke in the cells, go away
{
  const S = SIZE.map((v) => v * SIDE), full = new Uint8Array(S[0] * S[1] * S[2]), seen = new Uint8Array(full.length), step = [1, S[0], S[0] * S[1]], near = step.flatMap((s) => [s, -s]), index = (b, i) => b.c[0] * SIDE + (i % 9) + S[0] * (b.c[1] * SIDE + (floor(i / 9) % 9) + S[1] * (b.c[2] * SIDE + floor(i / 81)))
  const inner = (b, i) => b.c[0] * SIDE + (i % 9) < S[0] && b.c[1] * SIDE + (floor(i / 9) % 9) < S[1] && b.c[2] * SIDE + floor(i / 81) < S[2]
  for (const l of bricks) for (const b of l) for (let i = 0; i < 729; i++) if (b.v[i] < 0 && inner(b, i)) full[index(b, i)] = 1
  const crumb = new Uint8Array(full.length); let pieces = 0
  for (let s = 0; s < full.length; s++) { if (!full[s] || seen[s]) continue; const list = [s]; seen[s] = 1; for (let q = 0; q < list.length; q++) for (const d of near) { const k = list[q] + d; if (full[k] && !seen[k]) { seen[k] = 1; list.push(k) } } if (list.length < 120) { pieces++; for (const k of list) crumb[k] = 1 } }
  for (const l of bricks) { for (const b of l) for (let i = 0; i < 729; i++) if (b.v[i] < 0 && inner(b, i) && crumb[index(b, i)]) b.v[i] = 30; const kept = l.filter((b) => b.v.some((v) => v < 0)); l.splice(0, l.length, ...kept) }
  console.log('loose crumbs taken away', pieces)
}

// ---------- corners of the bricks and the bones that carry them
const matrix = new Map(), corners = [], ways = [], cellOf = [], names = [...new Set([...bodies.filter((b) => b.kind === 'bone' && b.name !== 'shod'), ...headBones].map((b) => b.name))], pair = Object.fromEntries(bodies.map((b) => [b.name, b.pair]))
const points = [...bodies, ...headBones.map((p) => ({ kind: 'bone', name: p.name, pair: false, parts: [p] }))].filter((b) => b.kind === 'bone' && b.name !== 'shod').flatMap((b) => { const o = []; for (const p of b.parts) for (let i = 0; i < p.points.length; i += 3) for (const s of b.pair && p.points[i + 2] < 0.13 ? [1, -1] : [1]) o.push([p.points[i], p.points[i + 1], s * p.points[i + 2], names.indexOf(b.name) * 2 + (s < 0 ? 1 : 0)]); return o })
const CELL = 0.02, grid = new Map(), key = (x, y, z) => (x + 200) * 1048576 + (y + 200) * 1024 + z + 200; for (const p of points) { const k = key(...XYZ.map((r) => floor(p[r] / CELL))); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p) }
function carriers(p, only) {
  const c = XYZ.map((r) => floor(p[r] / CELL)), found = new Map(); let best = 9
  for (let ring = 0; ring < 14 && (ring - 1) * CELL < best + 0.05; ring++) for (let x = -ring; x <= ring; x++) for (let y = -ring; y <= ring; y++) for (let z = -ring; z <= ring; z++) { if (max(abs(x), abs(y), abs(z)) !== ring) continue; for (const q of grid.get(key(c[0] + x, c[1] + y, c[2] + z)) ?? []) { if (!only(names[q[3] >> 1])) continue; const d = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (d < (found.get(q[3]) ?? 9)) { found.set(q[3], d); best = min(best, d) } } }
  const list = [...found].map(([b, d]) => [b, smooth(best + 0.05, best, d) / (d + 0.012) ** 4]).sort((a, b) => b[1] - a[1]).slice(0, 4), s = list.reduce((a, b) => a + b[1], 0); return list.map(([b, v]) => [b, v / s])
}
const stored = []; let g0 = 0; const info = GROUPS.map((g, i) => {
  for (const b of bricks[i]) {
    stored.push(b.v); for (let k = 0; k < 8; k++) {
      const c = [b.c[0] + (k & 1), b.c[1] + ((k >> 1) & 1), b.c[2] + (k >> 2)], key2 = g.domain + c.join(); if (!matrix.has(key2)) { matrix.set(key2, corners.length / 3); const p = XYZ.map((r) => LO[r] + c[r] * SIDE * H); corners.push(...p); const l = carriers(p, FOLLOWS[g.domain]); ways.push(ownLimb(g.domain, l.map(([b, v]) => [(b & 1 ? 'other:' : '') + names[b >> 1], v]), p).map(([name, v]) => [2 * names.indexOf(name.replace('other:', '')) + (name.startsWith('other:') ? 1 : 0), v])) }
      cellOf.push(matrix.get(key2))
    }
  }
  const o = { name: g.name, kind: g.sinew ? 'sinew' : 'muscle', first: g0, count: bricks[i].length, litres: +(volume[i] * 1000).toFixed(3), ...(g.ours && { ours: true }) }; g0 += bricks[i].length; return o
})
const bone = new Uint8Array(ways.length * 8), share = new Uint8Array(ways.length * 4)
ways.forEach((l, i) => { let left = 255; l.forEach(([b, v], k) => { const name = names[b >> 1]; for (const side of [0, 1]) bone[8 * i + 4 * side + k] = boneIndex(name, pair[name] ? side ^ (b & 1) : 0); const q = k === l.length - 1 ? left : min(left, round(v * 255)); share[4 * i + k] = q; left -= q }) })
const arrays = {}, parts = []; let byte = 0; const put = (k, a, type) => { const pad = (4 - (byte % 4)) % 4; if (pad) { parts.push(Buffer.alloc(pad)); byte += pad } arrays[k] = [byte, a.length, type]; parts.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); byte += a.byteLength }
put('corner', Float32Array.from(corners), 'Float32Array'); put('bone', bone, 'Uint8Array'); put('share', share, 'Uint8Array'); put('cell', Uint32Array.from(cellOf), 'Uint32Array'); const all = new Int8Array(729 * stored.length); stored.forEach((v, i) => all.set(v, 729 * i)); put('bricks', all, 'Int8Array')
const text = Buffer.from(JSON.stringify({ bodies: [], muscles: { h: H, band: BAND, lean: LEAN, groups: info }, arrays })), padded = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]), header = Buffer.alloc(8); header.write('LGS1'); header.writeUInt32LE(padded.length, 4)
const out = gzipSync(Buffer.concat([header, padded, ...parts]), { level: 9 }); writeFileSync(process.argv[2] ?? new URL('public/characters/ana-body-muscles.bin', root), out)
for (const g of info) console.log(g.name.padEnd(16), String(g.count).padStart(5), 'bricks', g.litres.toFixed(2), 'l')
console.log('one side', info.reduce((s, g) => s + g.litres, 0).toFixed(2), 'l; muscle', info.filter((g) => g.kind === 'muscle').reduce((s, g) => s + g.litres, 0).toFixed(2), 'l; bricks', stored.length, 'corners', corners.length / 3, 'file', (out.length / 1e6).toFixed(2), 'MB')
