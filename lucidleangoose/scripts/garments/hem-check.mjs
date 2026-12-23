// The swing of the free edges (src/engine/ana/hem-swing.js) on her real movements, in Node: how far, how fast it settles, the same at 30, 60 and 144 pictures a second, and no point nearer to trousers, belt, skin or sleeve than without it.
// node scripts/garments/hem-check.mjs [contact]
import { dressed, moves, rest } from './figure-node.mjs'
import { frames, matrices } from '../../docs/studies/rummage/figure.js'
import { beltBone } from '../../src/engine/ana/belt-bone.js'
import { hemSwing, swingShares, swungAt } from '../../src/engine/ana/hem-swing.js'

await frames()
export const SCENES = { stand: ['push', 6], step: ['push', 6, [[1, 30, [1, 0]]]], 'step to the side': ['push', 6, [[1, 30, [0, 1]]]], fall: ['push', 6, [[1, 70, [-1, 0]]]], bin: ['bin', 9] }
const mm = (v) => (1000 * v).toFixed(2)
/** The ways of the edges for each picture. each: take only every so many states of the record. */
export function swing({ links, rest }, rate, each = 1, calm = false) {
  const hem = hemSwing(rest), out = []; hem.step(1, matrices(links[0], rest, null, false), calm); out.push(hem.ways)
  for (let i = each; i < links.length; i += each) { hem.step(each / rate, matrices(links[i], rest, null, false), calm); out.push(hem.ways) } return out
}
const own = process.argv[1]?.endsWith('hem-check.mjs')
if (own && process.argv[2] !== 'contact') {
  for (const [name, [task, s, at]] of Object.entries(SCENES)) {
    const r = await moves(task, s, 240, at), ways = Object.fromEntries([240, 60, 30].map((rate) => [rate, swing(r, 240, 240 / rate)])), size = (w) => w.map((e) => Math.hypot(...e)), all = ways[60].map(size)
    const most = [0, 1, 2].map((e) => Math.max(...all.map((w) => w[e]))), apart = [30, 60].map((rate) => Math.max(...ways[rate].flatMap((w, i) => w.map((e, k) => { const f = ways[240][(i * 240) / rate][k]; return Math.hypot(e[0] - f[0], e[1] - f[1]) })))), calm = swing(r, 240, 4, true).map(size), fast = Math.max(...ways[60].slice(1).flatMap((w, i) => w.map((e, k) => Math.hypot(e[0] - ways[60][i][k][0], e[1] - ways[60][i][k][1])))) * 60
    if (name !== 'stand' && most[0] < 0.001) throw Error(name + ': nothing moves, so this check says nothing') // matrices() without its last argument gives zeros
    const odd = await moves(task, s, 144, at), o = swing(odd, 144), jerk = (l) => Math.max(...l.slice(2).flatMap((w, i) => w.map((e, k) => Math.hypot(...[0, 1].map((c) => e[c] - 2 * l[i + 1][k][c] + l[i][k][c])))))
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
    const g = [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]], v = -(f[0] * g[0] + f[1] * g[1] + f[2] * g[2]) / down, w = (e[0] * g[0] + e[1] * g[1] + e[2] * g[2]) / down; if (Math.min(v, w, 1 - v - w) < 0 && Math.min(-v, -w, 1 + v + w) < 0) continue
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

if (own && process.argv[2] === 'contact') {
  const mesh = await dressed(), a = mesh.userData, share = swingShares(a), joints = await rest(), all = near(a, mesh.geometry.index.array, share, { right: [joints[12][0], joints[12][2]], left: [joints[15][0], joints[15][2]] }), P = a.pos; console.log('points that swing: tail', share.filter((v) => v > 0).length, 'legs', share.filter((v) => v < 0).length)
  const edges = [['tail', (i) => share[i] > 0], ['right', (i) => share[i] < 0 && P[3 * i + 2] > 0], ['left', (i) => share[i] < 0 && P[3 * i + 2] < 0]]
  for (const [name, [task, s, at]] of Object.entries(SCENES)) { if (name === 'stand') continue
    const r = await moves(task, s, 60, at), hem = hemSwing(r.rest), list = []; r.links.forEach((l, i) => { hem.step(1 / 60, matrices(l, r.rest, null, false)); list.push({ i, values: hem.values.slice(), size: Math.max(...hem.ways.map((e) => Math.hypot(...e))) }) })
    // the states with the longest ways, at least 0.1 s apart
    const chosen = []; for (const q of [...list].sort((x, y) => y.size - x.size)) { if (chosen.length < 8 && chosen.every((c) => Math.abs(c.i - q.i) > 6)) chosen.push(q) }
    const seen = {}
    for (const { i, values } of chosen) { const M = beltBone(matrices(r.links[i], r.rest, null, false)), before = posed(a, share, M, null), after = posed(a, share, M, values), N = turnedNormals(a, M)
      for (const [edge, own] of edges) for (let k = 0; k < a.n; k++) { if (!own(k)) continue; const p = before.subarray(3 * k, 3 * k + 3), q = after.subarray(3 * k, 3 * k + 3); if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-4) continue
        for (const [what, tris] of Object.entries(all[edge])) { const d = through(p, q, tris, before, N), c = (seen[edge + ' to ' + what] ??= { moved: 0, 'go in': 0, 'most, mm': 0 }); c.moved++; if (d > 0) { c['go in']++; c['most, mm'] = Math.max(c['most, mm'], 1000 * d) } } } }
    console.log(name); for (const [k, c] of Object.entries(seen)) console.log('  ' + k.padEnd(24) + Object.entries(c).map(([n, v]) => n + ' ' + (Number.isInteger(v) ? v : v.toFixed(2))).join(', '))
  }
}
