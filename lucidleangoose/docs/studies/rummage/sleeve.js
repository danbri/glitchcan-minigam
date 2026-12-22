// The arms and sleeves of Ana's source mesh, made regular in the rest pose. That mesh is one skin: the sleeve, a rolled cuff with a sharp hook and the
// forearm, with no arm inside. Here the sleeve and the forearm become smooth tubes with a small part of their old folds, the shoulder loses its puffed
// step, and a real cuff (folded cloth with thickness, an opening and a lining) goes on the forearm. Record: docs/people-body/look-of-people.md, "The arm".
export const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t
const TOP = -.020, END = -.097, COUNT = 40 // the cuff: heights from the elbow (m), and points round the arm. Choices.
/** Neighbours of each place of the mesh. Points at one place (a seam of the picture) are one node. */
export function net(pos, tris) {
  const at = new Map(), node = new Int32Array(pos.length / 3), near = []; for (let i = 0; i < node.length; i++) { const k = [0, 1, 2].map(q => Math.round(pos[3 * i + q] * 1e4)).join(); if (!at.has(k)) { at.set(k, near.length); near.push(new Set()) } node[i] = at.get(k) }
  for (let j = 0; j < tris.length; j += 3) for (let q = 0; q < 3; q++) { const u = node[tris[j + q]], v = node[tris[j + (q + 1) % 3]]; if (u !== v) { near[u].add(v); near[v].add(u) } } return { node, near: near.map(s => [...s]) }
}
/** Smooth numbers (k for each point) on the net. how: share of the smooth value for each point, 0 to 1. back: the size is kept (Taubin). */
export function smooth({ node, near }, v, k, how, times, back = 0) {
  const n = near.length, a = new Float32Array(n * k), w = new Float32Array(n); node.forEach((m, i) => { w[m] = how[i]; for (let q = 0; q < k; q++) a[m * k + q] = v[i * k + q] }); const b = a.slice()
  for (let t = 0; t < times; t++) for (const f of back ? [.5, -back] : [.5]) { for (let m = 0; m < n; m++) if (w[m] && near[m].length) for (let q = 0; q < k; q++) { let s = 0; for (const o of near[m]) s += a[o * k + q]; b[m * k + q] = a[m * k + q] + f * w[m] * (s / near[m].length - a[m * k + q]) } a.set(b) }
  node.forEach((m, i) => { if (how[i]) for (let q = 0; q < k; q++) v[i * k + q] = a[m * k + q] })
}
/** Least squares for the radius round the arm: mean, first and second harmonic. L: rows [angle, radius, weight]. */
export function round(L) {
  const A = Array.from({ length: 5 }, (_, i) => Array.from({ length: 6 }, (_, j) => i === j ? 1e-4 : 0)); for (const [t, r, w] of L) { const f = [1, Math.cos(t), Math.sin(t), Math.cos(2 * t), Math.sin(2 * t), r]; for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) A[i][j] += w * f[i] * f[j] }
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k < 6; k++) A[j][k] -= f * A[i][k] } return A.map((r, i) => r[5] / r[i])
}
export const radius = (c, t) => c[0] + c[1] * Math.cos(t) + c[2] * Math.sin(t) + c[3] * Math.cos(2 * t) + c[4] * Math.sin(2 * t)
/** a: arrays of shape() in figure.js, with a.arm (share of the arm for each point) and a.side (1 right, -1 left). joints: shoulder, elbow, wrist (right). */
export function sleeves(a, [S, E, H], tris) {
  const { pos, nor, n } = a, N = net(pos, tris), how = new Float32Array(n), made = []
  // 1. The shoulder: smooth, with the size kept.
  for (let i = 0; i < n; i++) { const h = pos[3 * i + 1] - E[1]; how[i] = a.arm[i] > 0 ? step(.05, .3, a.arm[i]) * step(.11, .15, h) * (1 - step(.30, .335, h)) : 0 } smooth(N, pos, 3, how, 14, .52)
  for (const s of [1, -1]) {
    const line = y => { const t = Math.min(1, Math.max(0, (S[1] - y) / (S[1] - E[1]))), q = Math.min(1, Math.max(0, (E[1] - y) / (E[1] - H[1]))); return [0, 2].map(k => (S[k] + (E[k] - S[k]) * t + (H[k] - E[k]) * q) * (k ? s : 1)) }
    const own = []; for (let i = 0; i < n; i++) if (a.side[i] === s && a.arm[i] > .9) { const y = pos[3 * i + 1], h = y - E[1]; if (h > .22 || h < H[1] - E[1] + .02) continue; const [x, z] = line(y), dx = pos[3 * i] - x, dz = (pos[3 * i + 2] - z) * s; own.push([i, h, Math.atan2(dz, dx), Math.hypot(dx, dz)]) }
    // 2. The sleeve above the cuff and the skin below it, each as a smooth tube.
    const cloth = own.filter(p => p[1] > .002), bare = own.filter(p => p[1] < -.102), tube = (L, wide) => { const m = new Map(); return h => { const k = Math.round(h * 200); if (!m.has(k)) m.set(k, round(L.map(p => [p[2], p[3], Math.exp(-(((p[1] - k / 200) / wide) ** 2)) + 1e-9]))); return m.get(k) } }, up = tube(cloth, .035), low = tube(bare, .02)
    const sleeve = h => { const lo = Math.floor(Math.max(h, .015) * 200), f = Math.max(h, .015) * 200 - lo, c = up(lo / 200).map((v, k) => mix(v, up((lo + 1) / 200)[k], f)), t = step(.10, -.02, h); return [mix(c[0], .0435, t), c[1] * (1 - .8 * t), c[2] * (1 - .8 * t), c[3] * (1 - .5 * t), c[4] * (1 - .5 * t)] }
    const c0 = low(-.115), skin = h => { const lo = Math.floor(Math.min(h, -.115) * 200), f = Math.min(h, -.115) * 200 - lo, c = low(lo / 200).map((v, k) => mix(v, low((lo + 1) / 200)[k], f)), t = step(-.17, -.09, h); return [mix(c[0], Math.max(.0375, c[0]), t), c[1] * (1 - .7 * t), c[2] * (1 - .7 * t), c[3] * (1 - .3 * t), c[4] * (1 - .3 * t)] }
    const surface = (h, t) => { const k = step(TOP - .012, TOP - .034, h); return mix(radius(sleeve(h), t), radius(skin(h), t), k) }
    const point = (h, t, r) => { const y = E[1] + h, [x, z] = line(y); return [x + r * Math.cos(t), y, z + s * r * Math.sin(t)] }
    for (const [i, h, t, r] of own) { const goal = surface(h, t), hook = step(-.115, -.10, h) * (1 - step(-.012, .03, h)), keep = h < -.05 ? 1 : .4, more = Math.max(-.0035, Math.min(.0035, (r - radius(h < -.05 ? low(Math.min(h, -.115)) : up(Math.max(h, .015)), t)) * keep)) * (1 - hook), k = (1 - step(.13, .20, h)) * step(.9, .98, a.arm[i]); const p = point(h, t, mix(r, goal + more, k)); pos[3 * i] = p[0]; pos[3 * i + 2] = p[2] }
    made.push({ s, surface, skin, point })
  }
  normals(a, tris, N, i => a.arm[i] > .02)
  // The tubes have exact normals: folded triangles below the cuff must not disturb them.
  for (const { s, surface, point } of made) for (let i = 0; i < n; i++) { if (a.side[i] !== s || a.arm[i] < .95) continue; const h = pos[3 * i + 1] - E[1], w = step(-.125, -.10, h) * (1 - step(.0, .04, h)); if (!w) continue
    const o = point(h, 0, 0), t = Math.atan2((pos[3 * i + 2] - o[2]) * s, pos[3 * i] - o[0]), e = 1e-3, g = (surface(h + e, t) - surface(h - e, t)) / (2 * e), q = (surface(h, t + .01) - surface(h, t - .01)) / .02 / surface(h, t), v = [Math.cos(t) + q * Math.sin(t), -g, s * (Math.sin(t) - q * Math.cos(t))], l = Math.hypot(...v); let m = 0; for (let k = 0; k < 3; k++) { nor[3 * i + k] = mix(nor[3 * i + k], v[k] / l, w); m += nor[3 * i + k] ** 2 } for (let k = 0; k < 3; k++) nor[3 * i + k] /= Math.sqrt(m) }
  return made.map(cuff)
}
/** New normals for the chosen points: mean of the triangles at each place. */
export function normals({ pos, nor, n }, tris, { node, near }, which) {
  const m = new Float32Array(near.length * 3); for (let j = 0; j < tris.length; j += 3) { const [p, q, r] = [tris[j], tris[j + 1], tris[j + 2]], u = [0, 1, 2].map(k => pos[3 * q + k] - pos[3 * p + k]), v = [0, 1, 2].map(k => pos[3 * r + k] - pos[3 * p + k]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const i of [p, q, r]) for (let k = 0; k < 3; k++) m[3 * node[i] + k] += c[k] }
  for (let i = 0; i < n; i++) if (which(i)) { const o = 3 * node[i], l = Math.hypot(m[o], m[o + 1], m[o + 2]); if (l > 1e-12) for (let k = 0; k < 3; k++) nor[3 * i + k] = m[o + k] / l }
}
/** One cuff: a closed fold of cloth, rolled two times, with a soft top and bottom edge and a lining. */
function cuff({ s, surface, skin, point }) {
  const base = t => .5 * (surface(TOP, t) + .0435) + .0012 * Math.sin(3 * t + s) , path = [], add = (h, r, in_ = 0) => path.push([h, r, in_])
  add(TOP - .008, -.002, 1); for (let i = 0; i <= 4; i++) { const g = Math.PI * i / 8; add(TOP - .003 + .003 * Math.sin(Math.PI / 2 * (1 - Math.abs(1 - i / 2))) , .0045 * Math.sin(g)) } // the fold at the top
  const mid = (TOP + END) / 2; for (const h of [.9, .7, .5, .35, .22]) add(mix(mid, TOP, h), .0052); add(mid + .004, .0051); add(mid + .001, .0041); add(mid - .001, .0041); add(mid - .004, .0060) // the edge of the last roll
  for (const h of [.3, .55, .8]) add(mix(mid, END, h), .0062); for (let i = 0; i <= 6; i++) { const g = Math.PI * i / 6; add(END + .0025 - .0032 * Math.sin(g), .0035 + .0027 * Math.cos(g), i > 4 ? 1 : 0) } for (const h of [.012, .024, .034]) add(END + h, .0008 - .03 * h, 1)
  const P = [], C = [], out = [], M = path.length; for (let j = 0; j < COUNT; j++) { const t = 2 * Math.PI * j / COUNT, tilt = .0035 * Math.sin(t + .6 * s) + .0012 * Math.sin(2 * t + 1.7 * s); for (const [h, r, inner] of path) { P.push(point(h + tilt, t, Math.max(base(t) + r + .0006 * Math.sin(5 * t + 90 * h), radius(skin(h), t) + .002))); C.push([.70, .60, .50].map(v => v * (inner ? .45 : 1))) } }
  for (let j = 0; j < COUNT; j++) for (let i = 0; i + 1 < M; i++) { const u = j * M + i, v = ((j + 1) % COUNT) * M + i, q = s > 0 ? [u, u + 1, v, v, u + 1, v + 1] : [u, v, u + 1, v, v + 1, u + 1]; out.push(...q) } return { s, P, C, out }
}
/** Put new pieces of cloth behind the other points. pieces: { P: places, C: colours, out: triangles, own: true for a colour that the dye must not change }. weights(piece, place): bones and weights. */
export function wearPieces(a, pieces, weights) {
  const m = pieces.reduce((v, c) => v + c.P.length, 0), more = (v, k) => { const o = new v.constructor(k * (a.n + m)); o.set(v.subarray(0, k * a.n)); return o }, next = { ...a, n: a.n + m, sewn: a.sewn ?? a.n, dye: new Uint8Array(a.n + m) }; for (const [name, k] of [['pos', 3], ['nor', 3], ['uv', 2], ['tint', 3], ['flesh', 1], ['bone', 6], ['wt', 6]]) next[name] = more(a[name], k)
  let o = a.n; const tri = []; for (const c of pieces) { c.P.forEach((p, i) => { next.pos.set(p, 3 * (o + i)); next.tint.set(c.C[i], 3 * (o + i)); next.dye[o + i] = c.dye ?? 0; weights(c, p).forEach(([b, v], k) => { next.bone[6 * (o + i) + k] = b; next.wt[6 * (o + i) + k] = v }) }); for (const i of c.out) tri.push(o + i); o += c.P.length }
  normals(next, tri, net(next.pos, tri), i => i >= a.n); const plain = a.lists.findIndex(([l]) => l === -1); next.lists = a.lists.map((l, i) => i === plain ? [-1, [...l[1], ...tri]] : l); if (plain < 0) next.lists.unshift([-1, tri]); return next
}
