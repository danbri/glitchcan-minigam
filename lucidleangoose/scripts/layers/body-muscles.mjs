// Fit of the muscles and tendons of heath-body.bin (BodyParts3D 4.0, CC BY 4.0) on the bones of body-fit.mjs.
// node scripts/layers/body-muscles.mjs --look <folder> : the fitted parts for a quick picture. Record: docs/people-body/body-sdf.md.
// The file has no names. The groups are told from place and shape.
import { writeFileSync } from 'node:fs'
import { box } from './source-parts.mjs'
import { all, bodies, hypot, max, min, smooth, XYZ } from './body-fit.mjs'

// ---------- the map of a soft point: the maps of the bones near it, weighted by the distance to them
const SOFT = 0.012, CELL = 0.02, bones = bodies.filter((b) => b.kind === 'bone' && b.name !== 'shod').flatMap((b) => b.parts.map((p) => ({ name: b.name, map: p.map, points: p.from })))
const grid = new Map(), key = (x, y, z) => (x + 200) * 1048576 + (y + 200) * 1024 + z + 200
bones.forEach((b, i) => { for (let k = 0; k < b.points.length; k += 3) { const c = key(...XYZ.map((r) => Math.floor(b.points[k + r] / CELL))); if (!grid.has(c)) grid.set(c, []); grid.get(c).push([b.points[k], b.points[k + 1], b.points[k + 2], i]) } })
/** -> [[bone, distance]] of the bones near p, of those that `only` permits. */
function near(p, only) {
  const c = XYZ.map((r) => Math.floor(p[r] / CELL)), found = new Map(); let best = 9
  for (let ring = 0; ring < 12 && (ring - 1) * CELL < best + 0.05; ring++) for (let x = -ring; x <= ring; x++) for (let y = -ring; y <= ring; y++) for (let z = -ring; z <= ring; z++) {
    if (max(Math.abs(x), Math.abs(y), Math.abs(z)) !== ring) continue
    for (const q of grid.get(key(c[0] + x, c[1] + y, c[2] + z)) ?? []) { if (!only(bones[q[3]].name)) continue; const d = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (d < (found.get(q[3]) ?? 9)) { found.set(q[3], d); best = min(best, d) } }
  }
  return [...found]
}
/** Place of a soft point in Ana and the share of each bone, or null. only: a test on the name of a bone. */
export function soft(p, only) {
  const q = near(p, only); if (!q.length) return null
  const low = min(...q.map((v) => v[1])), out = [0, 0, 0], share = new Map(); let sum = 0
  for (const [i, d] of q) { const w = smooth(low + 0.05, low, d) / (d + SOFT) ** 4; if (!w) continue; const m = bones[i].map(p); sum += w; for (const k of XYZ) out[k] += w * m[k]; share.set(bones[i].name, (share.get(bones[i].name) ?? 0) + w) }
  return { at: out.map((v) => v / sum), share: [...share].map(([n, w]) => [n, w / sum]).sort((a, b) => b[1] - a[1]) }
}
const leg = (n) => /^(pelvis|femur|shin|patella|foot|v:|d:)/.test(n), hand = (n) => /^(ulna|radius|palm|finger)/.test(n)
/** The bones that a part of a group can follow: the hand hangs beside the thigh, but the thigh does not follow it. */
export const FOLLOWS = { arm: (n) => !leg(n), leg, trunk: (n) => !hand(n) }
const source = all.filter((p) => p.material !== 0 && p.material !== 11 && p.material !== 12 && p.points.length > 30).filter((p) => { const b = box(p.points); return b.lo[2] + b.hi[2] > -0.01 && b.lo[1] < 1.62 })
const groupOf = (p) => { const b = box(p.points), y = (b.lo[1] + b.hi[1]) / 2; return p.arm ? 'arm' : y < 1.03 && b.lo[1] < 1.0 ? 'leg' : 'trunk' }
export const muscles = []
for (const p of source) {
  const group = groupOf(p), points = new Float64Array(p.points.length); let lost = 0
  for (let i = 0; i < points.length; i += 3) { const m = soft(p.points.subarray(i, i + 3), FOLLOWS[group]); if (m) points.set(m.at, i); else lost++ }
  if (lost) console.log('part', p.n, 'left out:', lost, 'points with no bone near')
  else muscles.push({ ...p, points, from: p.points, group, kind: p.material === 2 ? 'sinew' : 'muscle' })
}
const volume = (points, t) => { let v = 0; const q = (i) => points.subarray(3 * i, 3 * i + 3); for (let k = 0; k < t.length; k += 3) { const [a, b, c] = [q(t[k]), q(t[k + 1]), q(t[k + 2])]; v += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]) } return v / 6 }
const sums = {}
for (const m of muscles) { const s = (sums[m.group] ??= [0, 0, 0]); s[0]++; s[1] += volume(m.from, m.triangles); s[2] += volume(m.points, m.triangles) }
for (const [g, [n, a, b]] of Object.entries(sums)) console.log(g.padEnd(6), n, 'parts, volume in the source', (1e6 * a).toFixed(0), 'ml, here', (1e6 * b).toFixed(0), 'ml')
if (process.argv[2] === '--look') {
  const plain = (b) => ({ name: b.name, pair: b.pair, kind: b.kind, parts: b.parts.map((p) => ({ points: Array.from(p.points), triangles: p.triangles })) })
  writeFileSync(process.argv[3] + '/fitted.json', JSON.stringify([...bodies.filter((b) => b.name !== 'shod').map(plain), ...muscles.map((m) => plain({ name: 'm' + m.n, pair: true, kind: m.kind, parts: [m] }))]))
}
