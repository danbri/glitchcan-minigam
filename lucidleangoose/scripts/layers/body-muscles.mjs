// Fit of the muscles and tendons of heath-body.bin (BodyParts3D 4.0, CC BY 4.0) on the bones of body-fit.mjs.
// Used by body-muscles-bake.mjs. Record: docs/people-body/body-sdf.md.
// The file has no names. The groups are told from place and shape.
import { readFileSync } from 'node:fs'
import { readBricks } from '../../src/engine/brick-sdf.js'
import { readHeadSdf } from '../../src/engine/characters/skin-shell.js'
import { box } from './source-parts.mjs'
import { cells, fatOver, openField, shape, surfaceOf } from './muscle-shape.mjs'
import { all, bodies, FLOOR, hypot, max, min, smooth, XYZ } from './body-fit.mjs'

// ---------- the map of a soft point: the maps of the bones near it, weighted by the distance to them
/** The one map of head-bones.mjs from the source to Ana's skull and neck (its values: `g` there, but in the middle: her head stands 13 mm to her left, see LEAN; the later changes of face and teeth do not touch the muscles of the neck). */
const G = [0.028585, 1.653069, 0, 0, -0.017618, 0.915301, 1.005155, 0.959656]
const skull = (p) => { const [s, c, u, v] = [Math.sin(G[4]), Math.cos(G[4]), Math.sin(G[3]), Math.cos(G[3])], x = (p[0] - 0.015) * G[5], y = (p[1] - FLOOR - 1.66) * G[6], z = p[2] * G[7], X = c * x - s * y; return [G[0] + v * X + u * z, G[1] + s * x + c * y, G[2] - u * X + v * z] }
/** Side shift of the soft parts from the root of the neck to the skull: [m, from height, to height]. */
export const LEAN = [-0.0132, 1.475, 1.575]
/** Neck bones and skull: they are in the file of the head, not in body-fit.mjs. */
export const headBones = [[396, 'v:24'], [397, 'v:23'], [381, 'v:22'], [384, 'v:21'], [387, 'v:20'], [390, 'v:19'], [392, 'v:18'], ...[420, 498, 606, 535, 505, 612, 620, 419, 493, 601, 497, 605, 621, 487, 595, 489, 597, 512, 618].map((n) => [n, 'head'])].map(([n, name]) => { const p = all[n], points = new Float64Array(p.points.length); for (let i = 0; i < points.length; i += 3) points.set(skull(p.points.subarray(i, i + 3)), i); return { ...p, name, map: skull, from: p.points, points } })
const SOFT = 0.012, CELL = 0.02, bones = [...bodies.filter((b) => b.kind === 'bone' && b.name !== 'shod').flatMap((b) => b.parts.map((p) => ({ name: b.name, map: p.map, points: p.from }))), ...headBones.map((p) => ({ name: p.name, map: p.map, points: p.from }))]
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
const beside = (b) => b.lo[2] > 0.165 && b.hi[1] < 1.0 && b.lo[1] > 0.6 // small sheets of the hand, beside the thigh
const groupOf = (p) => { const b = box(p.points), y = (b.lo[1] + b.hi[1]) / 2; return p.arm || beside(b) ? 'arm' : y < 1.03 && b.lo[1] < 1.0 ? 'leg' : 'trunk' }
export const muscles = []
/** The source has no hidden faces, so a part is an open surface. The fans of source-parts.mjs would be false sheets here: we take them away again. */
const open = (p) => p.caps?.length ? { points: p.points.slice(0, p.points.length - 3 * p.caps.length), triangles: p.triangles.slice(0, p.caps[0].at) } : p
for (const whole of source) {
  const p = { ...whole, ...open(whole) },  group = groupOf(p), points = new Float64Array(p.points.length); let lost = 0
  for (let i = 0; i < points.length; i += 3) { const m = soft(p.points.subarray(i, i + 3), FOLLOWS[group]); if (m) points.set(m.at, i); else lost++ }
  if (lost) console.log('part', p.n, 'left out:', lost, 'points with no bone near')
  else muscles.push({ ...p, points, from: p.points, group, kind: p.material === 2 ? 'sinew' : 'muscle' })
}

// ---------- her own shape
const root = new URL('../../', import.meta.url), suit = openField(process.env.SUIT ?? new URL('public/characters/ana-suit.bin', root), 'suit'), head = openField(new URL('public/characters/ana-head-skin.bin', root), 'skin')
const both = (f) => ({ ...f, at: (p) => { const a = f.at(p), b = f.at([p[0], p[1], -p[2]]); return (a + b + Math.sqrt((a - b) ** 2 + 4e-6)) / 2 } }) // the smaller of the two sides, with no crease where they are the same
/** Skin of the right side: the suit, and the head skin from the neck up. */
export const skins = [...surfaceOf(both(suit), [-0.2, 0, 0], [0.24, 1.43, 0.31], 0.006), ...surfaceOf(both(head), [-0.12, 1.43, 0], [0.12, 1.62, 0.12], 0.004)]
const armLine = (y) => 0.184 + (0.235 - 0.184) * max(0, min(1, (1.379 - y) / (1.379 - 0.864)))
for (const s of skins) { const [x, y, z] = s.p; s.arm = y < 1.36 && y > 0.84 && Math.hypot(x + 0.015, z - armLine(y)) < 0.062 && z > armLine(y) - 0.045 * smooth(1.40, 1.28, y) - 0.012; s.fat = fatOver(s.p, s.n, s.arm) + (s.arm ? 0 : 0.004 * smooth(0.96, 1.0, y) * smooth(1.24, 1.2, y)); s.still = !s.arm && s.n[0] > 0 && y > 1.12 && y < 1.36 }
if (!process.argv.includes('--source')) shape(muscles, [...bodies.filter((b) => b.name !== 'shod').flatMap((b) => b.parts), ...headBones].flatMap((p) => Array.from({ length: p.points.length / 3 }, (_, i) => p.points.subarray(3 * i, 3 * i + 3))), skins, { say: (t) => console.log(t) })
// The form above has a shoe. Tendons and small muscles of the foot, and the tendons at the wrist, go under the bare skin and out of the bones: each short piece (8 mm) moves as a whole, so that a cord stays round.
// LEAST: its middle under the skin, OFF: its middle out of the bones, m. Over the toes there are only 2 to 4 mm between skin and bone: there it takes the place in the middle.
const bare = openField(new URL('public/characters/ana-skin.bin', root), 'skin'), LEAST = 0.0045, OFF = 0.001, sole = (await readHeadSdf(readFileSync(new URL('public/characters/ana-body-bones.bin', root)))).bodies.filter((b) => /^(foot|shin)$/.test(b.name)), inBone = (p) => min(...sole.map((b) => readBricks(b, p)))
const slope = (f, p) => { const g = XYZ.map((k) => { const a = [...p], b = [...p]; a[k] += 0.002; b[k] -= 0.002; return f(a) - f(b) }), l = hypot(...g) || 1; return g.map((v) => v / l) }
if (!process.argv.includes('--source') && process.env.BARE !== '0') for (const m of muscles) {
  const at = (i) => m.points.subarray(3 * i, 3 * i + 3), here = (p) => (m.group === 'leg' ? smooth(0.12, 0.10, p[1]) : m.group === 'arm' && p[2] > 0.165 ? smooth(0.872, 0.888, p[1]) * smooth(0.96, 0.94, p[1]) : 0)
  const list = Array.from({ length: m.points.length / 3 }, (_, i) => i).filter((i) => here(at(i)) > 0); if (!list.length) continue
  for (let turn = 0; turn < 2; turn++) { // the second time after the mean of the neighbours
    const near = cells(list.map((i) => ({ i, p: [...at(i)] })), (q) => q.p, 0.008), go = new Map(), foot = m.group === 'leg'
    for (const i of list) {
      const c = [0, 0, 0]; let n = 0; near(at(i), 0.008, (q) => { n++; for (const k of XYZ) c[k] += q.p[k] }); for (const k of XYZ) c[k] /= n
      const q = [...c]; for (let step = 0; step < 24; step++) { const d = max(0, LEAST + bare.at(q)), e = foot ? max(0, OFF - inBone(q)) : 0; if (d < 1e-4 && e < 1e-4) break; const a = d ? slope(bare.at, q) : [0, 0, 0], b = e ? slope(inBone, q) : [0, 0, 0]; for (const k of XYZ) q[k] += 0.5 * (e * b[k] - d * a[k]) }
      go.set(i, q.map((v, k) => v - c[k]))
    }
    const mean = list.map((i) => { const s = [0, 0, 0]; let n = 0; near(at(i), 0.008, (q) => { n++; const g = go.get(q.i); for (const k of XYZ) s[k] += g[k] }); return s.map((v) => v / n) }) // no step from one piece to the next
    list.forEach((i, q) => { const p = at(i), h = here(p); for (const k of XYZ) p[k] += h * mean[q][k] })
  }
}
/** The bones as open parts, for the winding number. */
export const stiff = bodies.filter((b) => b.name !== 'shod' && b.kind === 'bone').flatMap((b) => b.parts.map((p) => ({ ...open(p), pair: b.pair }))).concat(headBones.map((p) => ({ ...open(p), pair: false })))
/** Below the armpit the trunk's muscles do not hang on the arm beside them. list: [[name of a bone, share], ...] of a point of the domain trunk at height y, m. */
export function offArm(list, y) {
  const t = Math.max(0, Math.min(1, (y - 1.16) / 0.1)), keep = t * t * (3 - 2 * t), l = list.map(([name, v]) => [name, /^(humerus|ulna|radius|hand)/.test(name) ? v * keep : v]), s = l.reduce((a, q) => a + q[1], 0)
  return s > 0 ? l.map(([name, v]) => [name, v / s]) : list
}
/** The nearest bone is not always the bone that carries a muscle: with the arm down the ribs are nearest to the inner side of the arm, and the other thigh to the inner side of a thigh. domain: arm, leg or trunk; list as above, "other:" before the name of a bone of the other side. */
export function ownLimb(domain, list, [, y, z]) {
  if (domain === 'trunk') return offArm(list, y)
  const ease = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }, low = ease(1.38, 1.3, y) * ease(0.1, 0.14, z), sum = new Map(), add = (name, v) => { if (v > 0) sum.set(name, (sum.get(name) ?? 0) + v) }
  for (const [name, v] of list) if (domain === 'arm' && /^(chest|v:|d:|pelvis|sternum)/.test(name)) { add('humerus', v * low); add('scapula', v * (1 - low)) } else if (domain === 'arm' && name === 'scapula') { const own = ease(1.34, 1.26, y) * ease(0.13, 0.15, z); add('humerus', v * own); add('scapula', v * (1 - own)) } else if (domain === 'leg') add(name.replace(/^other:/, ''), v); else add(name, v)
  return [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4)
}
