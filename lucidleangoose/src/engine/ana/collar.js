// The collar of Ana's shirt: it lies near her neck, leans with it and has the thickness of cloth at its open edges. Two steps of clothes-fit.js, so the mesh file has them. Every layer of the collar gets the same smooth field of the place,
// so points that lie together stay together and no seam opens. Test: tests/collar.test.js. Record: docs/people-body/garments.md, "The collar follows the neck".
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** The upright line in the middle of the neck, x and z at rest, m. */
const AXIS = [-0.0047, -0.0024]
/** Distance from that line to the skin of the neck, mm, each 30 degrees from -120 (her left) over 0 (the back) to 120 (her right), at the heights LEVEL; and to the stand of the collar as the pattern makes it. */
const NECK = [[54, 59, 62, 69, 70, 70, 66, 62, 55], [59, 63, 67, 68, 67, 66, 64, 59, 54], [65, 67, 68, 66, 57, 58, 57, 53, 51], [68, 67, 61, 55, 47, 43, 45, 46, 50], [70, 65, 56, 50, 43, 39, 38, 42, 51]], LEVEL = [1.46, 1.48, 1.5, 1.52, 1.54], STAND = [72, 74, 79, 81, 81, 81, 79, 73, 65]
/** Room between neck and stand at its foot, and so much more at its top, mm; the farthest that the cloth moves, mm; the share of the turn of her neck at a height that the cloth there follows. */
export const ROOM = 8, MORE = 5, MOST = 45, FOLLOW = 0.7
/** The free edges are a fold of cloth: so thick, and so wide on the other side, m. */
export const THICK = 0.002, UNDER = 0.009

const round = (row, u) => { const t = Math.min(7.999, Math.max(0, u)), i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f); return row[i] + s * (row[i + 1] - row[i]) }
/** How far the cloth at a place goes toward the neck, m. */
export function nearer(x, y, z) {
  const u = x - AXIS[0], w = z - AXIS[1], r = Math.hypot(u, w); if (y < 1.43 || r > 0.135 || r < 0.02) return 0
  const angle = Math.atan2(w, -u) * 57.29578, at = (angle + 120) / 30, h = Math.min(3.999, Math.max(0, (y - LEVEL[0]) / 0.02)), k = Math.floor(h), neck = round(NECK[k], at) + (h - k) * (round(NECK[k + 1], at) - round(NECK[k], at))
  const free = round(STAND, at) - neck - ROOM - MORE * step(1.48, 1.54, y), soft = MOST * (1 - Math.exp(-Math.max(0, free) / MOST)) // never outward, and a soft limit
  return 0.001 * soft * step(1.43, 1.48, y) * (1 - step(0.096, 0.133, r)) * (1 - 0.65 * step(105, 150, Math.abs(angle)))
}
/** The share of the head for cloth at a place: the skin of the neck has 0 at 1.485 m and 1 at 1.60 m. */
export const withHead = (x, y, z) => FOLLOW * step(1.485, 1.6, y) * (1 - step(0.105, 0.135, Math.hypot(x - AXIS[0], z - AXIS[1])))

const moved = (x, y, z) => { const d = nearer(x, y, z), u = x - AXIS[0], w = z - AXIS[1], r = Math.hypot(u, w) || 1; return [x - (d * u) / r, y, z - (d * w) / r] }
/** a: the arrays of the clothes mesh; cloth: the number of the shirt. Places and normals; the shares come after the step that gives the head's share to the chest. */
export function nearNeck(a, cloth) {
  const E = 5e-4; let count = 0
  for (let i = 0; i < a.n; i++) {
    if (a.part[i] !== cloth) continue; const p = [a.pos[3 * i], a.pos[3 * i + 1], a.pos[3 * i + 2]]; if (nearer(...p) < 1e-5) continue
    // the normal goes with the inverse transpose of the change of the place, here from differences: its columns are the cross products of the changed axes
    const [X, Y, Z] = [0, 1, 2].map((k) => { const q = p.slice(), s = p.slice(); q[k] += E; s[k] -= E; const u = moved(...q), v = moved(...s); return u.map((c, j) => (c - v[j]) / (2 * E)) }), cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const n = [a.nor[3 * i], a.nor[3 * i + 1], a.nor[3 * i + 2]], c = [cross(Y, Z), cross(Z, X), cross(X, Y)], o = [0, 1, 2].map((k) => c[0][k] * n[0] + c[1][k] * n[1] + c[2][k] * n[2]), l = Math.hypot(...o) || 1
    a.pos.set(moved(...p), 3 * i); a.nor.set(o.map((v) => v / l), 3 * i); count++
  }
  return count
}
/** The cloth leans with the neck: a part of each share goes to the head. */
export function leanWithNeck(a, cloth, head) {
  for (let i = 0; i < a.n; i++) {
    if (a.part[i] !== cloth) continue; const s = withHead(a.pos[3 * i], a.pos[3 * i + 1], a.pos[3 * i + 2]); if (s < 0.004) continue
    let least = 6 * i; for (let k = 6 * i; k < 6 * i + 6; k++) if (a.wt[k] < a.wt[least]) least = k
    a.wt[least] = 0; let sum = 0; for (let k = 6 * i; k < 6 * i + 6; k++) sum += a.wt[k]; for (let k = 6 * i; k < 6 * i + 6; k++) a.wt[k] *= (1 - s) / sum; a.wt[least] = s; a.bone[least] = head
  }
}
/** The free edges of the cloth at the opening of the collar get a side of THICK and a strip UNDER on the other side of the cloth. lists: triangles by material [{ l }]; size: numbers for each point of each array. -> new points */
export function thickEdges(a, lists, size, cloth) {
  const P = (i) => [a.pos[3 * i], a.pos[3 * i + 1], a.pos[3 * i + 2]], names = new Map(), id = (i) => { const k = P(i).map((v) => Math.round(v * 5000)).join(); return names.get(k) ?? names.set(k, names.size).get(k) }, edges = new Map()
  const here = (i) => a.part[i] === cloth && a.pos[3 * i + 1] > 1.405 && a.pos[3 * i + 1] < 1.5 && a.pos[3 * i] > 0.036 && Math.abs(a.pos[3 * i + 2]) < 0.056 // the front opening
  lists.forEach(({ l }, list) => { for (let j = 0; j < l.length; j += 3) for (let k = 0; k < 3; k++) { const u = l[j + k], v = l[j + ((k + 1) % 3)], o = l[j + ((k + 2) % 3)]; if (a.part[u] !== cloth) continue; const p = id(u), q = id(v); if (p === q) continue; const key = p < q ? p + '_' + q : q + '_' + p; edges.set(key, edges.has(key) ? null : { u, v, o, p, q, list }) } })
  const open = [...edges.values()].filter((e) => e && here(e.u) && here(e.v)), next = new Map(); for (const { p, q } of open) for (const [x, y] of [[p, q], [q, p]]) (next.get(x) ?? next.set(x, []).get(x)).push(y)
  const free = open.filter(({ p, q }) => !next.get(p).some((x) => x !== q && next.get(q).includes(x))), at = new Map() // not the one hole of three edges, which is no opening
  for (const e of free) { const [U, V, O] = [P(e.u), P(e.v), P(e.o)], d = U.map((x, k) => V[k] - x), l = Math.hypot(...d) || 1, w = O.map((x, k) => x - U[k]), s = w.reduce((t, x, k) => t + x * d[k], 0) / l / l, i = w.map((x, k) => x - s * d[k]), m = Math.hypot(...i) || 1; for (const [n, x] of [[e.p, e.u], [e.q, e.v]]) { const t = at.get(n) ?? { x, i: [0, 0, 0] }; i.forEach((c, k) => { t.i[k] += c / m }); at.set(n, t) } }
  const add = [], first = a.n; for (const t of at.values()) { const p = P(t.x), n = [0, 1, 2].map((k) => a.nor[3 * t.x + k]), dot = n.reduce((s, c, k) => s + c * t.i[k], 0), i = t.i.map((c, k) => c - dot * n[k]), l = Math.hypot(...i) || 1, inward = i.map((c) => c / l); t.new = first + add.length
    add.push({ x: t.x, p, n: inward.map((c) => -c) }, { x: t.x, p: p.map((c, k) => c - THICK * n[k]), n: inward.map((c, k) => -c * 0.7 - n[k] * 0.7) }, { x: t.x, p: p.map((c, k) => c - THICK * n[k] + UNDER * inward[k]), n: n.map((c) => -c) }) }
  const n = first + add.length; for (const [k, s] of Object.entries(size)) { const v = new a[k].constructor(s * n); v.set(a[k]); add.forEach(({ x }, j) => v.set(a[k].subarray(s * x, s * x + s), s * (first + j))); a[k] = v }
  add.forEach(({ p, n }, j) => { a.pos.set(p, 3 * (first + j)); a.nor.set(n, 3 * (first + j)) }); a.n = n
  for (const { p, q, list } of free) { const u = at.get(p).new, v = at.get(q).new; for (const r of [0, 1]) lists[list].l.push(v + r, u + r, u + r + 1, v + r, u + r + 1, v + r + 1) }
  return add.length
}
