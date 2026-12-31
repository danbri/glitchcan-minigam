// The skin of the arm goes on inside the sleeve. The clothes mesh had no skin under the clothes, so one could look into a rolled sleeve and see a ragged end of the forearm. Here the open edge grows rings up to TOP, above the elbow:
// at the edge they take over its place and normal, and from 45 mm on they lie on the form of the arm, ROOM under its skin, and move with the bones of the arm at their height (bend in twist.js). Last step but one of clothes-fit.js, so the mesh file has it. Test: tests/arm-in-sleeve.test.js. Record: docs/people-body/garments.md, "The arm in the sleeve".
import { bend } from '../../../docs/studies/rummage/twist.js'
export { bend as armWeights }
const SKIN = 1, RINGS = 8, SOFT = 0.045
/** Height of the last ring in the rest pose, and how far the arm in the sleeve lies under the form of her skin, m, and so much more at the last ring, that no cuff comes to: it must not come through the cloth. */
export const TOP = 1.2, ROOM = 0.009, THIN = 0.028
/** From this height, just inside the lowest edge of the cuff, the forearm gets thinner by SLIM, m: its widest place was as wide as the inner side of the cuff (0 to 1 mm of room), and the two surfaces went through each other in triangles. */
export const CUFF = 1.002, SLIM = 0.005
/** Middle (x, |z|) and half sizes (x, z) of the arm by height, m, measured on the stored form of her body at rest. */
const ARM = [[0.94, -0.02, 0.231, 0.03, 0.03], [0.98, -0.02, 0.23, 0.032, 0.032], [1.02, -0.018, 0.23, 0.034, 0.036], [1.06, -0.018, 0.228, 0.038, 0.038], [1.1, -0.021, 0.225, 0.037, 0.037], [1.14, -0.02, 0.22, 0.037, 0.036], [1.18, -0.018, 0.212, 0.044, 0.039], [1.22, -0.015, 0.205, 0.052, 0.042]]
const arm = (y) => { let i = 1; while (i < ARM.length - 1 && y > ARM[i][0]) i++; const [a, b] = [ARM[i - 1], ARM[i]], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))); return a.slice(1).map((v, k) => v + t * (b[k + 1] - v)) }
const ease = (t) => { const s = Math.min(1, Math.max(0, t)); return s * s * (3 - 2 * s) }

/** The open upper edge of the skin of one arm as a ring of points, in order: [{ at: first point at this place, list }]. side: 1 right, -1 left. */
export function edgeOf(a, lists, side) {
  const { pos, part } = a, ids = new Map(), id = (i) => { const k = [0, 1, 2].map((c) => Math.round(pos[3 * i + c] * 1e5)).join(); return ids.get(k) ?? (ids.set(k, i), i) }, edges = new Map()
  lists.forEach(({ l }, list) => { for (let j = 0; j < l.length; j += 3) { const t = [l[j], l[j + 1], l[j + 2]]; if (!t.every((i) => part[i] === SKIN && side * pos[3 * i + 2] > 0.12 && pos[3 * i + 1] > 0.9 && pos[3 * i + 1] < 1.15)) continue; for (let k = 0; k < 3; k++) { const u = id(t[k]), v = id(t[(k + 1) % 3]), key = Math.min(u, v) + '_' + Math.max(u, v); edges.set(key, edges.has(key) ? null : { u, v, list }) } } })
  // The ring that goes highest: the lower one is the cut of the selection.
  const free = [...edges.values()].filter((e) => e && pos[3 * e.u + 1] > 0.93 && pos[3 * e.v + 1] > 0.93), next = new Map(free.map((e) => [e.u, e])), rings = []
  for (const e of free) { if (e.done) continue; const ring = []; for (let q = e; q && !q.done; q = next.get(q.v)) { q.done = true; ring.push({ at: q.u, list: q.list }) } rings.push(ring) }
  return rings.sort((p, q) => q.length - p.length)[0] ?? []
}

/** a: the arrays of the clothes mesh; lists: its triangles by material, [{ l }]; size: numbers for each point of each array; rest: the joints of the solver. Adds the points and the triangles. */
export function armsInSleeves(a, lists, size, rest) {
  const points = [], add = [], shares = (i) => { const m = new Map(); for (let k = 6 * i; k < 6 * i + 6; k++) if (a.wt[k]) m.set(a.bone[k], (m.get(a.bone[k]) ?? 0) + a.wt[k]); return m }
  for (const side of [1, -1]) {
    const ring = edgeOf(a, lists, side), N = ring.length; if (N < 8) continue
    for (let i = 0; i < a.n; i++) { const y = a.pos[3 * i + 1], z = side * a.pos[3 * i + 2]; if (a.part[i] !== SKIN || z < 0.15 || y < CUFF || y > 1.15) continue; const [cx, cz] = arm(y), dx = a.pos[3 * i] - cx, dz = z - cz, r = Math.hypot(dx, dz), k = 1 - Math.min(0.4, (SLIM * ease((y - CUFF) / 0.028)) / r); a.pos[3 * i] = cx + dx * k; a.pos[3 * i + 2] = side * (cz + dz * k) }
    const first = a.n + points.length, P = (i) => [a.pos[3 * i], a.pos[3 * i + 1], side * a.pos[3 * i + 2]]
    for (let r = 1; r <= RINGS; r++) for (const { at } of ring) {
      const [x, y0, z] = P(at), y = y0 + (TOP - y0) * (r / RINGS) ** 1.4, [cx0, cz0] = arm(y0), [cx, cz, rx, rz] = arm(y), room = ROOM + THIN * ease((y - 1.1) / (TOP - 1.1)), dx = x - cx0, dz = z - cz0, t = ease((y - y0) / SOFT), h = 1 / Math.hypot(dx / (rx - room), dz / (rz - room)), k = 1 + t * (h - 1), p = [cx + dx * k, y, side * (cz + dz * k)]
      const w = new Map(); for (const [m, s] of [[shares(at), 1 - t], [new Map(bend(side > 0 ? 0 : 1, 1, y, rest)), t]]) for (const [b, v] of m) if (v * s) w.set(b, (w.get(b) ?? 0) + v * s)
      const six = [...w].sort((u, v) => v[1] - u[1]).slice(0, 6), sum = six.reduce((s, [, v]) => s + v, 0), out = [dx / (rx * rx), 0, (side * dz) / (rz * rz)], l = Math.hypot(...out)
      points.push({ from: at, p, n: [0, 1, 2].map((c) => a.nor[3 * at + c] * (1 - t) + (out[c] / l) * t), six: six.map(([b, v]) => [b, v / sum]) })
    }
    for (let r = 0; r < RINGS; r++) for (let j = 0; j < N; j++) { const k = (j + 1) % N, o = (r, j) => (r ? first + (r - 1) * N + j : ring[j].at); add.push([ring[j].list, o(r, k), o(r, j), o(r + 1, j)], [ring[j].list, o(r, k), o(r + 1, j), o(r + 1, k)]) }
  }
  const n = a.n + points.length; for (const [k, s] of Object.entries(size)) { const v = new a[k].constructor(s * n); v.set(a[k]); points.forEach(({ from }, j) => v.set(a[k].subarray(s * from, s * from + s), s * (a.n + j))); a[k] = v }
  points.forEach(({ p, n: [x, y, z], six }, j) => { const i = a.n + j, l = Math.hypot(x, y, z) || 1; a.pos.set(p, 3 * i); a.nor.set([x / l, y / l, z / l], 3 * i); for (let k = 0; k < 6; k++) { a.bone[6 * i + k] = six[k]?.[0] ?? 0; a.wt[6 * i + k] = six[k]?.[1] ?? 0 } })
  a.n = n; for (const [list, ...t] of add) lists[list].l.push(...t); return points.length
}

/** The end of the sleeve goes behind the lining of the rolled cuff. The sleeve of the source mesh ends inside the cuff in a torn line of triangles, 1.01 to 1.04 m high and nearer to the arm than the lining, so one saw a jagged border on the forearm.
 *  Here that end takes the place of the lining plus BEHIND, so that the lining hides it, and comes back to its own form up to 1.08 m. a: the arrays; lists: triangles by material; cloth: the number of the shirt. -> points that moved */
export const BEHIND = 0.0024
export function endBehindCuff(a, lists, cloth) {
  const { pos, part } = a, R = 48; let count = 0
  for (const side of [1, -1]) {
    const up = new Map(), key = (i) => [0, 1, 2].map((c) => Math.round(pos[3 * i + c] * 2e4)).join(), find = (x) => { while (up.get(x) !== x) x = up.get(x); return x }, seen = new Map()
    for (const { l } of lists) for (let j = 0; j < l.length; j += 3) { const t = [l[j], l[j + 1], l[j + 2]]; if (!t.every((i) => part[i] === cloth && side * pos[3 * i + 2] > 0.13 && pos[3 * i + 1] < 1.12)) continue; const k = t.map((i) => { const k = seen.get(i) ?? key(i); seen.set(i, k); if (!up.has(k)) up.set(k, k); return k }); up.set(find(k[0]), find(k[1])); up.set(find(k[1]), find(k[2])) }
    const groups = new Map(); for (const [i, k] of seen) { const r = find(k); (groups.get(r) ?? groups.set(r, []).get(r)).push(i) }
    const cuff = [...groups.values()].filter((l) => l.every((i) => i >= a.sewn)).sort((p, q) => q.length - p.length)[0]; if (!cuff || cuff.length < 400) continue // the cuff is one closed piece of new points
    const own = new Set(cuff), polar = (i) => { const [cx, cz] = arm(pos[3 * i + 1]), x = pos[3 * i] - cx, z = side * pos[3 * i + 2] - cz; return [cx, cz, x, z, Math.hypot(x, z), ((Math.atan2(z, x) / (2 * Math.PI) + 1) % 1) * R] }
    const lining = new Float64Array(R).fill(9); for (const i of cuff) { const y = pos[3 * i + 1]; if (y < 1.012 || y > 1.045) continue; const [, , , , r, u] = polar(i); for (const b of [Math.floor(u) % R, Math.ceil(u) % R]) lining[b] = Math.min(lining[b], r) }
    for (const [i] of seen) {
      if (own.has(i)) continue; const y = pos[3 * i + 1], w = 1 - ease((y - 1.047) / 0.033); if (w <= 0) continue; const [cx, cz, x, z, r, u] = polar(i), b = Math.floor(u) % R, f = u - Math.floor(u), to = lining[b] * (1 - f) + lining[(b + 1) % R] * f + BEHIND
      if (r > 0.058 || to > 0.07) continue; const k = 1 + (w * (to - r)) / r; pos[3 * i] = cx + x * k; pos[3 * i + 2] = side * (cz + z * k); count++
    }
  }
  return count
}

/** A ring of cloth between arm and sleeve, at the height PLUG. The clothes hold no body, so one could look into the cuff, through the sleeve and the trunk, and out at the neck: the floor showed beside the forearm. Its outer points are points of the sleeve,
 *  so they go with it in each pose. size: numbers for each point of each array. -> new points */
export const PLUG = 1.09, SPOKES = 24
export function plugSleeves(a, lists, size, cloth) {
  const add = [], tri = []
  for (const side of [1, -1]) {
    const best = Array.from({ length: SPOKES }, () => ({ d: 9 })), [cx, cz] = arm(PLUG)
    lists.forEach(({ l }, list) => { for (const i of l) { if (a.part[i] !== cloth) continue; const x = a.pos[3 * i] - cx, y = a.pos[3 * i + 1], z = side * a.pos[3 * i + 2] - cz, r = Math.hypot(x, z); if (Math.abs(y - PLUG) > 0.03 || r > 0.056 || r < 0.03) continue; const u = ((Math.atan2(z, x) / (2 * Math.PI) + 1) % 1) * SPOKES, k = Math.round(u) % SPOKES, off = Math.abs(u - Math.round(u)), d = Math.abs(y - PLUG) + 0.02 * off; if (d < best[k].d) best[k] = { d, i, list } } })
    const spokes = best.filter((b) => b.d < 9), N = spokes.length, first = a.n + add.length; if (N < 12) continue
    for (const { i } of spokes) { const x = a.pos[3 * i] - cx, z = side * a.pos[3 * i + 2] - cz, y = a.pos[3 * i + 1]; for (const f of [0.985, 0.4]) add.push({ from: i, p: [cx + x * f, y, side * (cz + z * f)] }) }
    for (let j = 0; j < N; j++) { const k = (j + 1) % N, [p, q, r, s] = [first + 2 * j, first + 2 * k, first + 2 * j + 1, first + 2 * k + 1], t = side > 0 ? [p, q, r, r, q, s] : [q, p, r, q, r, s]; tri.push([spokes[j].list, ...t]) }
  }
  const n = a.n + add.length; for (const [k, s] of Object.entries(size)) { const v = new a[k].constructor(s * n); v.set(a[k]); add.forEach(({ from }, j) => v.set(a[k].subarray(s * from, s * from + s), s * (a.n + j))); a[k] = v }
  add.forEach(({ p }, j) => { a.pos.set(p, 3 * (a.n + j)); a.nor.set([0, -1, 0], 3 * (a.n + j)) }); a.n = n; for (const [list, ...t] of tri) lists[list].l.push(...t); return add.length
}
