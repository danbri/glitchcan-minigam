// The swing of the free edges (src/engine/ana/hem-swing.js) on her real movements, in Node: how far, how fast it settles, the same at 30, 60 and 144 pictures a second, and no point nearer to trousers, belt, skin or sleeve than without it.
// node scripts/garments/hem-check.mjs [contact]
import { dressed, moves, rest } from './figure-node.mjs'
import { frames, matrices } from '../../docs/studies/rummage/figure.js'
import { handFrames } from '../../src/engine/ana/hand-anatomy.js'
import { beltBone } from '../../src/engine/ana/belt-bone.js'
import { EDGES, hemSwing, swingShares, swungAt } from '../../src/engine/ana/hem-swing.js'

await frames()
export const SCENES = { stand: ['push', 6], step: ['push', 6, [[1, 30, [1, 0]]]], 'step to the side': ['push', 6, [[1, 30, [0, 1]]]], fall: ['push', 6, [[1, 90, [-1, 0]]]], 'fall to the side': ['push', 6, [[1, 70, [0, 1]]]], bin: ['bin', 9], dance: ['dance', 9] }
const mm = (v) => (1000 * v).toFixed(2)
/** The ways of the edges for each picture. each: take only every so many states of the record. meet: for the contact (hem-swing.js), as in the app. */
export function swing({ links, rest }, rate, meet, each = 1, calm = false) {
  const hem = hemSwing(rest, meet), out = []; hem.step(1, beltBone(matrices(links[0], rest, handFrames(links[0]), true)), calm); out.push(hem.ways)
  for (let i = each; i < links.length; i += each) { hem.step(each / rate, beltBone(matrices(links[i], rest, handFrames(links[i]), true)), calm); out.push(hem.ways) } return out
}
const own = process.argv[1]?.endsWith('hem-check.mjs')
if (own && process.argv[2] !== 'contact') {
  const { meet } = (await dressed(true)).userData
  for (const [name, [task, s, at]] of Object.entries(SCENES)) {
    const r = await moves(task, s, 240, at, true, { recovery: false }), ways = Object.fromEntries([240, 60, 30].map((rate) => [rate, swing(r, 240, meet, 240 / rate)])), size = (w) => w.map((e) => Math.hypot(...e)), all = ways[60].map(size)
    const most = [0, 1, 2].map((e) => Math.max(...all.map((w) => w[e]))), apart = [30, 60].map((rate) => Math.max(...ways[rate].flatMap((w, i) => w.map((e, k) => { const f = ways[240][(i * 240) / rate][k]; return Math.hypot(e[0] - f[0], e[1] - f[1]) })))), calm = swing(r, 240, meet, 4, true).map(size), fast = Math.max(...ways[60].slice(1).flatMap((w, i) => w.map((e, k) => Math.hypot(e[0] - ways[60][i][k][0], e[1] - ways[60][i][k][1])))) * 60
    if (name !== 'stand' && most[0] < 0.001) throw Error(name + ': nothing moves, so this check says nothing') // matrices() without its last argument gives zeros
    const odd = await moves(task, s, 144, at, true, { recovery: false }), o = swing(odd, 144, meet), jerk = (l) => Math.max(...l.slice(2).flatMap((w, i) => w.map((e, k) => Math.hypot(...[0, 1].map((c) => e[c] - 2 * l[i + 1][k][c] + l[i][k][c])))))
    console.log(name.padEnd(17) + r.says.padEnd(12) + `longest way mm: tail ${mm(most[0])}, legs ${mm(most[1])} ${mm(most[2])}; last second ${mm(Math.max(...all.slice(-60).flat()))}; 30 and 60 pictures against 240: ${apart.map(mm).join(', ')}; speed ${fast.toFixed(2)} m/s; reduced motion ${mm(Math.max(...calm.flat()))}; jump from picture to picture at 60: ${mm(jerk(ways[60]))}, at 144: ${mm(jerk(o))}`)
  }
}

/** Places of all points in a posture (m). values: of hemSwing, or null for the clothes without a swing. */
export function posed({ pos, bone, wt, n }, share, M, values) {
  const out = new Float32Array(3 * n)
  for (let i = 0; i < n; i++) {
    const p = [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]]; if (values && share[i]) { const { way, out: o } = swungAt(p, share[i] / 127, values); p[0] += o[0] * way; p[2] += o[1] * way }
    for (let j = 6 * i; j < 6 * i + 6; j++) if (wt[j]) for (let k = 0, m = 12 * bone[j]; k < 3; k++, m += 4) out[3 * i + k] += wt[j] * (M[m] * p[0] + M[m + 1] * p[1] + M[m + 2] * p[2] + M[m + 3])
  }
  return out
}
/** The way of a point from p to q: how much of it (m) lies behind a triangle that it goes in through; 0 when it goes in nowhere. The side of a triangle comes from its normals, so an open end of a sleeve or a shoe gives no wrong side. */
export function through(p, q, triangles, P, normals) {
  const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], long = Math.hypot(...d); let most = 0
  for (const [i, j, k] of triangles) {
    if (Math.abs(P[3 * i] - p[0]) > 0.08 || Math.abs(P[3 * i + 1] - p[1]) > 0.08 || Math.abs(P[3 * i + 2] - p[2]) > 0.08) continue
    const e = [0, 1, 2].map((r) => P[3 * j + r] - P[3 * i + r]), f = [0, 1, 2].map((r) => P[3 * k + r] - P[3 * i + r]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], out = [0, 1, 2].reduce((s, r) => s + n[r] * (normals[3 * i + r] + normals[3 * j + r] + normals[3 * k + r]), 0) < 0 ? -1 : 1, down = -(n[0] * d[0] + n[1] * d[1] + n[2] * d[2]); if (down * out <= 0) continue // it goes out here, or beside it
    const a = [0, 1, 2].map((r) => p[r] - P[3 * i + r]), t = (n[0] * a[0] + n[1] * a[1] + n[2] * a[2]) / down; if (t < 0 || t > 1) continue
    const g = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]], v = (f[0] * g[0] + f[1] * g[1] + f[2] * g[2]) / down, w = -(e[0] * g[0] + e[1] * g[1] + e[2] * g[2]) / down; if (Math.min(v, w, 1 - v - w) < 0) continue
    most = Math.max(most, (1 - t) * long)
  }
  return most
}
/** What lies near each edge, without the ledge that moves with the tail. A turn-up that meets the inner side of the shoe was in the opening of the shoe before it moved: that is a matter of the posture. middle: the middles of the two turn-ups (x, z). -> { tail: { trousers: [corners], ... }, legs: {...} } */
export function near(a, index, share, middle) {
  const { part, pos, nor, bone, wt } = a, looksIn = (t, [mx, mz]) => t.reduce((s, i) => s + nor[3 * i] * (pos[3 * i] - mx) + nor[3 * i + 2] * (pos[3 * i + 2] - mz), 0) < 0, arm = (i) => { let s = 0; for (let k = 6 * i; k < 6 * i + 6; k++) if ((bone[k] >= 2 && bone[k] <= 9) || (bone[k] >= 17 && bone[k] < 110)) s += wt[k]; return s > 0.5 }, y = (i) => pos[3 * i + 1], side = (i) => pos[3 * i + 2] < 0, out = { tail: { trousers: [], belt: [], 'arm and hand': [] }, right: { shoe: [], 'inner side of the shoe': [], 'other leg': [] }, left: { shoe: [], 'inner side of the shoe': [], 'other leg': [] } }
  for (let j = 0; j < index.length; j += 3) { const t = [index[j], index[j + 1], index[j + 2]], i = t[0], q = part[i]
    if (q === 3 && y(i) > 0.75 && !t.some((k) => share[k])) out.tail.trousers.push(t); if (q === 4) out.tail.belt.push(t); if ((q === 1 || q === 2) && arm(i)) out.tail['arm and hand'].push(t)
    if (q === 5 || (q === 3 && y(i) < 0.55)) { const own = side(i) ? 'left' : 'right', other = side(i) ? 'right' : 'left'; if (q === 5) out[own][looksIn(t, middle[own]) ? 'inner side of the shoe' : 'shoe'].push(t); out[other]['other leg'].push(t) } }
  return out
}
export function turnedNormals({ nor, bone, wt, n }, M) { const out = new Float32Array(3 * n); for (let i = 0; i < n; i++) for (let j = 6 * i; j < 6 * i + 6; j++) if (wt[j]) for (let k = 0, m = 12 * bone[j]; k < 3; k++, m += 4) out[3 * i + k] += wt[j] * (M[m] * nor[3 * i] + M[m + 1] * nor[3 * i + 1] + M[m + 2] * nor[3 * i + 2]); return out }

const BOX = 0.04
/** The triangles near each place, so that not every pair is looked at. P: places of the points. */
export function grid(triangles, P) {
  const m = new Map(), at = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512
  for (const t of triangles) { const [lo, hi] = [Math.min, Math.max].map((f, s) => [0, 1, 2].map((r) => Math.floor((f(...t.map((i) => P[3 * i + r])) + (s ? 0.02 : -0.02)) / BOX))); for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = at(x, y, z); m.has(k) ? m.get(k).push(t) : m.set(k, [t]) } }
  return (p) => m.get(at(...[0, 1, 2].map((r) => Math.floor(p[r] / BOX)))) ?? []
}
/** All that the contact check needs. index: the drawn triangles. free: a swing without any limit. */
export async function stage() {
  const mesh = await dressed(true), a = mesh.userData, index = mesh.geometry.index.array, joints = await rest(true), share = swingShares(a), middle = { right: [joints[12][0], joints[12][2]], left: [joints[15][0], joints[15][2]] }
  const free = hemSwing(joints); return { a, index, share, joints, near: near(a, index, share, middle), free: { values: free.values, hold: (_, root) => root }, held: hemSwing(joints, a.meet) }
}
/** The longest way of all edges in one posture, in a direction (radians): what goes in where. M: matrices with the belt bone. hem: free or held of stage(). -> { 'tail to trousers': [points, longest, m], ... , left: part of the ways that the contact leaves } */
export function worst({ a, share, near: all }, hem, M, turn, before = posed(a, share, M, null), normals = turnedNormals(a, M), grids = new Map()) {
  const values = hem.values.slice(), out = { left: [0, 0, 0] }; EDGES.forEach((e, i) => { const l = Math.sqrt(e.most), r = hem.hold(i, [l * Math.cos(turn), l * Math.sin(turn)], M); values[4 * i] = r[0]; values[4 * i + 1] = r[1]; out.left[i] = (r[0] ** 2 + r[1] ** 2) / e.most })
  const after = posed(a, share, M, values)
  for (const [edge, own] of [['tail', (i) => share[i] > 0], ['right', (i) => share[i] < 0 && a.pos[3 * i + 2] > 0], ['left', (i) => share[i] < 0 && a.pos[3 * i + 2] < 0]]) for (const [what, tris] of Object.entries(all[edge])) {
    if (!grids.has(tris)) grids.set(tris, grid(tris, before)); const at = grids.get(tris); let points = 0, most = 0
    for (let k = 0; k < a.n; k++) { if (!own(k)) continue; const p = before.subarray(3 * k, 3 * k + 3), q = after.subarray(3 * k, 3 * k + 3); if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-4) continue; const list = at(p); if (!list.length) continue; const d = through(p, q, list, before, normals); if (d > 0) { points++; most = Math.max(most, d) } }
    out[edge + ' to ' + what] = [points, most]
  }
  return out
}
/** Postures for the contact check: { name: [M, ...] }, rate a second. */
export async function postures(rate) {
  const list = { step: ['push', 4, [[1, 30, [1, 0]]]], 'step to the side': ['push', 4, [[1, 30, [0, 1]]]], 'step back': ['push', 4, [[1, 30, [-1, 0]]]], 'fall to the front': ['push', 3, [[1, 90, [1, 0]]]], 'fall to the back': ['push', 3, [[1, 90, [-1, 0]]]], 'fall to the right': ['push', 3, [[1, 70, [0, 1]]]], 'fall to the left': ['push', 3, [[1, 70, [0, -1]]]], dance: ['dance', 8], bin: ['bin', 9] }, out = {}
  for (const [name, [task, s, at]] of Object.entries(list)) { const r = await moves(task, s, rate, at); if (name.startsWith('fall') && !r.fell) throw Error(name + ' is no fall: ' + r.says); out[name] = r.links.map((l) => beltBone(matrices(l, r.rest, handFrames(l), true).slice())) }
  const { bonesIn } = await import('./pose.mjs'), joints = await rest(true); for (const name of ['arm', 'overhead', 'side', 'reach', 'bend', 'twist', 'sit', 'squat']) out[name] = [beltBone((await bonesIn(name, joints)).slice())]
  return out
}
if (own && process.argv[2] === 'contact') {
  const s = await stage(), all = await postures(+(process.argv[3] ?? 3)), turns = Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4); console.log('points that swing: tail', s.share.filter((v) => v > 0).length, 'legs', s.share.filter((v) => v < 0).length)
  for (const [name, list] of Object.entries(all)) {
    const sum = { free: {}, held: {} }, left = [0, 0, 0]; let n = 0
    for (const M of list) { const before = posed(s.a, s.share, M, null), normals = turnedNormals(s.a, M), grids = new Map(); for (const turn of turns) { n++; for (const how of ['free', 'held']) { const r = worst(s, s[how], M, turn, before, normals, grids); for (const [k, v] of Object.entries(r)) if (k === 'left') { if (how === 'held') v.forEach((x, i) => (left[i] += x)) } else { const c = (sum[how][k] ??= [0, 0]); c[0] = Math.max(c[0], v[0]); c[1] = Math.max(c[1], v[1]) } } } }
    const say = (q) => Object.entries(q).filter(([, v]) => v[0]).map(([k, v]) => `${k} ${v[0]} points ${mm(v[1])} mm`).join('; ') || 'nothing goes in'
    console.log(`${name}, ${list.length} states: ways that stay ${left.map((v) => Math.round((100 * v) / n) + ' %').join(', ')}\n  no limit: ${say(sum.free)}\n  limit:    ${say(sum.held)}`)
  }
}
