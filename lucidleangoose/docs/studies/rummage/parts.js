// Which garment is each triangle of Ana's mesh? The source mesh is one skin with one picture; its colours part shirt and trousers only roughly.
// Here the mesh is cut along the real hem of the shirt, each triangle gets a number (PART), no point belongs to two garments, and the shirt tail
// lies on the trousers with an edge of its own. Record: docs/people-body/look-of-people.md, "The clothes".
import { net, normals, step } from './sleeve.js?v=1'
/** Numbers of the parts, for each point of the mesh (userData.part); the three points of a triangle have the same number. */
export const PART = { skin: 1, shirt: 2, trousers: 3, belt: 4, shoes: 5 }
// Height of the shirt hem (m, rest pose) every 7.5 degrees round the body from the back over her left side to the front, read from the source picture.
const LINE = [1.02, 1.02, 1.02, 1.0205, 1.022, 1.024, 1.0275, 1.0335, 1.0425, 1.048, 1.053, 1.056, 1.053, 1.044, 1.0275, 1.016, 1.0025, .99, .98, .974, .969, .9665, .965, .963, .9635, .9655, .9665, .9695, .9725, .978, .981, .99, 1., 1.0225, 1.044, 1.067, 1.069, 1.069, 1.068, 1.06, 1.051, 1.0405, 1.0345, 1.029, 1.026, 1.023, 1.0215, 1.0205]
const N = LINE.length, SOFT = LINE.map((_, i) => [-2, -1, 0, 1, 2].reduce((s, k) => s + LINE[(i + k + N) % N] * [.08, .24, .36, .24, .08][k + 2], 0))
/** Height of the hem in the direction x, z from the middle of the body. */
export const hem = (x, z) => { const t = ((Math.atan2(z, x) / Math.PI + 1) * N / 2 + N) % N, i = Math.floor(t), f = t - i, p = k => SOFT[(i + k + N) % N]; return p(0) + .5 * f * (p(1) - p(-1) + f * (2 * p(-1) - 5 * p(0) + 4 * p(1) - p(2) + f * (3 * (p(0) - p(1)) + p(2) - p(-1)))) }
const TOP = .099 // m: the shoe is cut here (rest pose); above it are the old hem and ankle strap. A smooth shaft goes from the cut to 25 mm higher, inside the trouser hem. Choices.
const TAIL = .0040 // m between the shirt tail and the trousers at the hem. Choice.

/** a: the finished arrays of figure.js. n: number of points of the source mesh. len: size of the person. belt: angle => height of the belt. */
export function parts(a, n, len, belt) {
  const size = { pos: 3, nor: 3, uv: 2, tint: 3, flesh: 1, bone: 6, wt: 6, dye: 1 }, more = Object.fromEntries(Object.keys(size).map(k => [k, []])), part = new Uint8Array(a.n); let m = a.n
  const get = (k, i) => i < a.n ? a[k].subarray(size[k] * i, size[k] * (i + 1)) : more[k][i - a.n], low = i => i < n && a.arm[i] < .3 && a.pos[3 * i + 1] > .9 && a.pos[3 * i + 1] < 1.12, over = i => a.pos[3 * i + 1] < .5 ? TOP - a.pos[3 * i + 1] : a.pos[3 * i + 1] - hem(a.pos[3 * i], a.pos[3 * i + 2])
  const add = f => { for (const k in size) more[k].push(f(k)); return m++ }
  // A new point on the line from p to q, where the hem crosses it.
  const cross = (p, q) => { const u = over(p), f = u / (u - over(q)), w = new Map(); for (const [i, g] of [[p, 1 - f], [q, f]]) for (let k = 0; k < 6; k++) if (a.wt[6 * i + k]) w.set(a.bone[6 * i + k], (w.get(a.bone[6 * i + k]) ?? 0) + g * a.wt[6 * i + k])
    const s = [...w].sort((x, y) => y[1] - x[1]).slice(0, 6), t = s.reduce((x, y) => x + y[1], 0); return k => k === 'dye' ? [1] : k === 'bone' || k === 'wt' ? Array.from({ length: 6 }, (_, i) => s[i] ? k === 'wt' ? s[i][1] / t : s[i][0] : 0) : Array.from({ length: size[k] }, (_, i) => a[k][size[k] * p + i] * (1 - f) + a[k][size[k] * q + i] * f) }
  const number = new Map(), edge = [], cuffs = [], made = new Map(), at = (p, q, side) => { const k = Math.min(p, q) + '_' + Math.max(p, q) + side; if (!made.has(k)) { const i = add(p < q ? cross(p, q) : cross(q, p)); made.set(k, i); number.set(i, side) } return made.get(k) }
  const kind = (l, t) => { const i = t[0]; if (l === -1) return t.every(i => i >= a.sewn) ? [PART.shirt, PART.belt, PART.trousers][a.dye[i]] : a.flesh[i] > .3 ? PART.skin : PART.shirt
    if (t.some(i => a.arm[i] > .5)) return t.reduce((s, i) => s + a.pos[3 * i + 1], 0) / 3 * len < 1.021 ? PART.skin : PART.shirt; if (t.filter(i => a.flesh[i] > .45 && a.pos[3 * i + 1] < .3).length > 2) return PART.shoes; return a.pos[3 * i + 1] > .5 && t.reduce((s, i) => s + over(i), 0) > 0 ? PART.shirt : PART.trousers }
  const lists = a.lists.map(([l, list]) => { const out = []; for (let j = 0; j < list.length; j += 3) { let t = [list[j], list[j + 1], list[j + 2]], up = t.map(i => over(i) > 0), c = up.filter(Boolean).length
      const shoe = l === 0 && kind(l, t) === PART.shoes; if (shoe && c === 0) continue
      if (l !== 0 || c === 0 || c === 3 || !shoe && !t.every(low)) { out.push([t, kind(l, t)]); continue }
      while (up[0] === up[1] || up[0] === up[2]) { t = [t[1], t[2], t[0]]; up = [up[1], up[2], up[0]] } // the first point is alone on its side
      const [p, q, r] = t; if (shoe) { const u = at(p, q, PART.shoes), v = at(p, r, PART.shoes); cuffs.push(up[0] ? [v, u] : [u, v]); out.push(...(up[0] ? [[[p, u, v], PART.shoes]] : [[[u, q, r], PART.shoes], [[u, r, v], PART.shoes]])); continue }
      const S = up[0] ? PART.shirt : PART.trousers, O = up[0] ? PART.trousers : PART.shirt; out.push([[p, at(p, q, S), at(p, r, S)], S], [[at(p, q, O), q, r], O], [[at(p, q, O), r, at(p, r, O)], O]); edge.push(up[0] ? [at(p, q, S), at(p, r, S)] : [at(p, r, S), at(p, q, S)]) } return [l, out] })
  const shaft = new Map(), wall = [], ring = i => { if (!shaft.has(i)) { const v = Object.fromEntries(Object.keys(size).map(k => [k, [...get(k, i)]])); shaft.set(i, [i, ...[.008, .017, .025].map(h => { const j = add(k => k === 'pos' ? [v.pos[0], v.pos[1] + h, v.pos[2]] : v[k]); number.set(j, PART.shoes); return j })]) } return shaft.get(i) }
  for (const [p, q] of cuffs) { const u = ring(p), v = ring(q); for (let i = 0; i < 3; i++) wall.push([[u[i], v[i], u[i + 1]], PART.shoes], [[u[i + 1], v[i], v[i + 1]], PART.shoes]) } lists.find(([l]) => l === 0)[1].push(...wall)
  // No point in two parts: a point that a second part needs is made again.
  const owner = new Uint8Array(m + 1e5), twin = new Map(); for (const [i, v] of number) owner[i] = v
  const index = lists.map(([l, out]) => [l, out.flatMap(([t, v]) => t.map(i => { if (!owner[i]) owner[i] = v; if (owner[i] === v) return i; const k = i + '_' + v; if (!twin.has(k)) { const old = Object.fromEntries(Object.keys(size).map(k => [k, [...get(k, i)]])), j = add(k => k === 'dye' && i < a.sewn ? [1] : old[k]); owner[j] = v; twin.set(k, j) } return twin.get(k) }))])
  // The shirt tail stands off from the trousers, more toward the hem.
  const place = i => i < a.n ? a.pos.subarray(3 * i, 3 * i + 3) : more.pos[i - a.n], norm = i => get('nor', i), out = i => { const [x, , z] = norm(i), r = Math.hypot(x, z) || 1; return [x / r, z / r] }
  const tail = new Set(); for (const [l, t] of index) if (l === 0) for (const i of t) if (owner[i] === PART.shirt) { const p = place(i), y = belt(Math.atan2(p[2], p[0])) - .024; if (p[1] < y && p[1] > .9 && Math.hypot(p[0], p[2]) < .24 && !(i < n && a.arm[i] > .3)) tail.add(i) }
  for (const i of tail) { const p = place(i), h = hem(p[0], p[2]), y = belt(Math.atan2(p[2], p[0])) - .024, k = TAIL * step(0, 1, (y - p[1]) / Math.max(.02, y - h)), [x, z] = out(i); p[0] += x * k; p[2] += z * k }
  // Its edge: a fold of cloth that goes round to the trousers.
  const fold = new Map(), lip = [], PATH = [[0, 0, 1], [-.0009, -.0004, .9], [-.0014, -.0013, .8], [-.0009, -.0023, .55], [.0010, -.0030, .4], [.0040, -TAIL - .0012, .35]]
  const row = i => { if (!fold.has(i)) { const p = [...place(i)], [x, z] = out(i), old = Object.fromEntries(['bone', 'wt'].map(k => [k, [...get(k, i)]])); fold.set(i, PATH.map(([h, d, c]) => { const j = add(k => k === 'pos' ? [p[0] + x * d, p[1] + h, p[2] + z * d] : k === 'nor' ? [x, 0, z] : k === 'tint' ? [.70, .60, .50].map(v => v * c) : k === 'bone' || k === 'wt' ? old[k] : k === 'uv' ? [0, 0] : [0]); owner[j] = PART.shirt; return j })) } return fold.get(i) }
  for (const [p, q] of edge) { const u = row(p), v = row(q); for (let i = 0; i + 1 < PATH.length; i++) lip.push(u[i], v[i], u[i + 1], u[i + 1], v[i], v[i + 1]) }
  const next = { ...a, n: m, part: owner.slice(0, m), lists: index }; for (const k in size) { const v = new a[k].constructor(size[k] * m); v.set(a[k]); more[k].forEach((x, i) => v.set(x, size[k] * (a.n + i))); next[k] = v }
  // The way round of the edge triangles: out of the body.
  for (let j = 0; j < lip.length; j += 6) { const [p, q, r] = [lip[j], lip[j + 1], lip[j + 2]].map(i => next.pos.subarray(3 * i, 3 * i + 3)), u = [0, 1, 2].map(k => q[k] - p[k]), v = [0, 1, 2].map(k => r[k] - p[k]), c = [u[1] * v[2] - u[2] * v[1], 0, u[0] * v[1] - u[1] * v[0]]; if (c[0] * p[0] + c[2] * p[2] < 0) for (const k of [j, j + 3]) [lip[k + 1], lip[k + 2]] = [lip[k + 2], lip[k + 1]] }
  const rim = new Set([...fold.values()].flat()), first = [...fold.values()].map(r => r[0]), old = new Map([...fold].map(([i, r]) => [r[0], [...next.nor.subarray(3 * i, 3 * i + 3)]])); normals(next, lip, net(next.pos, lip), i => rim.has(i)); for (const i of first) next.nor.set(old.get(i), 3 * i)
  next.hem = Float32Array.from(next.part, (v, i) => v !== PART.shirt || rim.has(i) || next.pos[3 * i + 1] > 1.12 || i < n && a.arm[i] > .3 ? 51 : Math.min(51, Math.max(0, 900 * (next.pos[3 * i + 1] - hem(next.pos[3 * i], next.pos[3 * i + 2])))))
  const plain = next.lists.findIndex(([l]) => l === -1); next.lists[plain][1].push(...lip); return next
}
