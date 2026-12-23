// The belt, the trouser legs and the shoes of Ana's source mesh, made clean in the rest pose. In that mesh the belt is paint on a lumpy shirt, the trousers
// end in a ragged edge above black ankle straps, and all is one skin. Here the waist becomes smooth and gets a real belt, the trouser legs become longer and
// get a hem with thickness, and the feet become plain closed shoes (their colour is in ../faces/skin.js). Record: docs/people-body/look-of-people.md, "The clothes".
import { net, normals, round, radius, smooth, step, mix } from './sleeve.js?v=1'
const LEATHER = [.048, .022, .012], METAL = [.33, .27, .17], HEM = .098, OLD = .222 // HEM: height of the new trouser edge from the floor (m); OLD: height of the old one
export const belt = t => 1.1275 - .0165 * Math.cos(t) // middle height of the belt in the source picture, measured from its brown points
/** Largest distance from the axis at each of N angles, where the plane y cuts the triangles. */
function section(pos, tris, y, N, x0, z0, ok) {
  const far = new Float32Array(N); for (let j = 0; j < tris.length; j += 3) { const t = [tris[j], tris[j + 1], tris[j + 2]], h = t.map(i => pos[3 * i + 1] - y); if (Math.min(...h) >= 0 || Math.max(...h) <= 0 || !t.every(ok)) continue
    const e = []; for (let m = 0; m < 3; m++) { const o = (m + 1) % 3; if (h[m] * h[o] < 0) { const f = h[m] / (h[m] - h[o]); e.push([mix(pos[3 * t[m]], pos[3 * t[o]], f) - x0, mix(pos[3 * t[m] + 2], pos[3 * t[o] + 2], f) - z0]) } }
    if (e.length === 2) for (let k = 0; k <= 8; k++) { const x = mix(e[0][0], e[1][0], k / 8), z = mix(e[0][1], e[1][1], k / 8), i = Math.round((Math.atan2(z, x) / 6.283185 + 1) * N) % N; far[i] = Math.max(far[i], Math.hypot(x, z)) } }
  for (let g = 0; g < 4; g++) for (let i = 0; i < N; i++) if (!far[i]) far[i] = far[(i + 1) % N] || far[(i + N - 1) % N]; for (let g = 0; g < 3; g++) { const o = far.slice(); for (let i = 0; i < N; i++) far[i] = .25 * o[(i + N - 1) % N] + .5 * o[i] + .25 * o[(i + 1) % N] } return far
}
/** A closed band round an axis. at(t, h, r): place. path: [height, distance, colour]. */
function band(N, path, at, color) { const P = [], C = [], out = [], M = path.length; for (let j = 0; j < N; j++) for (const p of path) { P.push(at(2 * Math.PI * j / N, p[0], p[1])); C.push(color.map(v => v * (p[2] ?? 1))) } for (let j = 0; j < N; j++) for (let i = 0; i + 1 < M; i++) { const u = j * M + i, v = ((j + 1) % N) * M + i; out.push(u, u + 1, v, v, u + 1, v + 1) } return { P, C, out } }

/** a: arrays of shape() in figure.js. ankles: the two ankle joints. Changes the waist and the legs; returns the new pieces { P, C, out, on: 'belt', 'right' or 'left' }. */
export function clothes(a, tris, ankles) {
  const { pos, n, flesh } = a, N = net(pos, tris), how = new Float32Array(n), made = []
  // 1. The waist: the painted belt has lumps up to 25 mm. Smooth them, then put a belt on it.
  for (let i = 0; i < n; i++) { const d = pos[3 * i + 1] - belt(Math.atan2(pos[3 * i + 2], pos[3 * i])); how[i] = a.arm[i] < .3 ? step(-.062, -.03, d) * (1 - step(.03, .062, d)) : 0 } smooth(N, pos, 3, how, 40)
  const R = 72, rows = [-.022, -.011, 0, .011, .022].map(h => { const r = new Float32Array(R), by = new Map(); for (let j = 0; j < R; j++) { const y = Math.round((belt(2 * Math.PI * j / R) + h) * 500) / 500; if (!by.has(y)) by.set(y, section(pos, tris, y, R, 0, 0, i => a.arm[i] < .3)); r[j] = by.get(y)[j] } for (let g = 0; g < 4; g++) { const o = r.slice(); for (let i = 0; i < R; i++) r[i] = Math.max(o[i], .25 * o[(i + R - 1) % R] + .5 * o[i] + .25 * o[(i + 1) % R]) } return r }), wide = (t, h) => { const u = ((t / (2 * Math.PI) + 1) % 1) * R, i = Math.floor(u) % R, f = u - Math.floor(u), k = Math.min(3.999, Math.max(0, (h + .022) / .011)), m = Math.floor(k), row = r => mix(r[i], r[(i + 1) % R], f); return mix(row(rows[m]), row(rows[m + 1]), k - m) }
  const round_ = (t, h, r) => { const q = wide(t, h) + r; return [q * Math.cos(t), belt(t) + h, q * Math.sin(t)] }, W = .019, T = .0045
  const ring = (w, t0, t1, c, lift = 0) => [[-w + .003, -.004, .5], [-w + .0006, .0015 + lift, .7], [-w, t0 + lift, .8], [-w + .0012, t1 + lift, 1], [-w * .5, t1 + .0003 + lift, 1], [0, t1 + .0005 + lift, 1], [w * .5, t1 + .0003 + lift, 1], [w - .0012, t1 + lift, 1], [w, t0 + lift, .9], [w - .0006, .0015 + lift, .7], [w - .003, -.004, .5]]
  made.push({ on: 'belt', ...band(R, ring(W, T - .0012, T), round_, LEATHER) })
  // The loose end of the belt lies on it, to her right side; the buckle is a plain frame at the front.
  { const P = [], C = [], out = [], path = ring(W * .93, T - .001, T, LEATHER, .0042), M = path.length, K = 14, t0 = -.02, t1 = .62; for (let j = 0; j <= K; j++) { const u = j / K, t = mix(t0, t1, u), s = u > .86 ? Math.sqrt(Math.max(.3, 1 - ((u - .86) / .14) ** 2)) : 1; for (const [h, r, c] of path) { P.push(round_(t, h * s, r)); C.push(LEATHER.map(v => v * c * 1.08)) } } for (let j = 0; j < K; j++) for (let i = 0; i + 1 < M; i++) { const u = j * M + i, v = u + M; out.push(u, u + 1, v, v, u + 1, v + 1) } made.push({ on: 'belt', P, C, out }) }
  { const P = [], C = [], out = [], K = 40, Q = 8, t0 = -.03, half = [.021, .0245], b = .0024, lift = T + .0055; for (let j = 0; j < K; j++) { const g = 2 * Math.PI * j / K, pw = v => Math.sign(v) * Math.abs(v) ** .45, cx = pw(Math.cos(g)), cy = pw(Math.sin(g)); for (let i = 0; i < Q; i++) { const q = 2 * Math.PI * i / Q, e = 1 + b * Math.cos(q) / half[0], x = cx * half[0] * e, y = cy * half[1] * e, t = t0 + x / wide(t0, 0); P.push(round_(t, Math.max(-.022, Math.min(.022, y)), lift + b * Math.sin(q))); P[P.length - 1][1] = belt(t) + y; C.push(METAL) } }
    for (let j = 0; j < K; j++) for (let i = 0; i < Q; i++) { const u = j * Q + i, v = ((j + 1) % K) * Q + i, u1 = j * Q + (i + 1) % Q, v1 = ((j + 1) % K) * Q + (i + 1) % Q; out.push(u, v, u1, v, v1, u1) } made.push({ on: 'belt', P, C, out }) }
  // 2. The trouser legs: the lower part becomes a smooth tube and goes down over the shoe. The old ankle stays hidden in it.
  for (const s of [1, -1]) {
    const [ax, , az] = ankles[s > 0 ? 0 : 1], mid = y => { const k = step(.34, .20, y); return [mix(-.017, ax + .003, k), mix(s * .102, az, k)] }, low = [.064, .003, 0, .011, 0] // choice: 6.3 cm mean radius at the hem, longer to the front and the back for the shoe
    const own = []; for (let i = 0; i < n; i++) { const y = pos[3 * i + 1]; if (y > .40 || y < .10 || Math.sign(pos[3 * i + 2]) !== s) continue; const [x, z] = mid(y), dx = pos[3 * i] - x, dz = (pos[3 * i + 2] - z) * s; own.push([i, y, Math.atan2(dz, dx), Math.hypot(dx, dz)]) }
    const L = own.filter(p => p[1] > .225), cache = new Map(), fit = y => { const k = Math.round(y * 200); if (!cache.has(k)) cache.set(k, round(L.map(p => [p[2], p[3], Math.exp(-(((p[1] - k / 200) / .03) ** 2)) + 1e-9]))); return cache.get(k) }, tube = y => { const q = Math.max(.25, y) * 200, m = Math.floor(q), f = q - m, c = fit(m / 200), d = fit((m + 1) / 200), k = step(.33, HEM + .01, y); return c.map((v, i) => mix(mix(v, d[i], f), low[i], k)) }
    const place = (y, t, r) => { const [x, z] = mid(y); return [x + r * Math.cos(t), y, z + s * r * Math.sin(t)] }
    for (const [i, y, t, r] of own) { if (y < .185) { if (y > .115) { flesh[i] = .5; const p = place(y > .175 ? .13 : y, t, Math.min(r, .046)); for (let k = 0; k < 3; k++) pos[3 * i + k] = p[k] } continue }
      const k = Math.min(1, (.36 - y) / (.36 - OLD)), to = y > .36 ? y : .36 - (.36 - HEM - .004) * k ** 1.0, rest = Math.max(-.004, Math.min(.004, (r - radius(fit(Math.max(y, .25)), t)) * .5)) * step(.215, .25, y), p = place(to, t, mix(r, radius(tube(to), t) + rest, 1 - step(.33, .39, y))); for (let q = 0; q < 3; q++) pos[3 * i + q] = p[q]; flesh[i] = .1 }
    const r = (t, y) => radius(tube(y), t), path = [[HEM + .040, -.0025], [HEM + .0395, .0008, .8], [HEM + .038, .0022], [HEM + .020, .0026], [HEM + .008, .0028], [HEM + .002, .0026], [HEM, .0012, .9], [HEM + .0004, -.0008, .7], [HEM + .003, -.0022, .5], [HEM + .03, -.0035, .4]]
    const b = band(40, path, (t, y, d) => place(y, t, r(t, y) + d), [.70, .66, .62]); if (s < 0) for (let j = 0; j < b.out.length; j += 3) [b.out[j + 1], b.out[j + 2]] = [b.out[j + 2], b.out[j + 1]]; made.push({ on: s > 0 ? 'right' : 'left', ...b })
  }
  // 3. The shoes: the old straps and toes become one smooth upper. The sole and the heel stay.
  const top = new Float32Array(n); for (let i = 0; i < n; i++) { const y = pos[3 * i + 1], x = pos[3 * i], z = Math.abs(pos[3 * i + 2]); top[i] = y < .115 && a.arm[i] < .1 && z < .2 ? step(.012, .03, y) * step(-.05, -.02, x) : 0; if (y < .115 && a.arm[i] < .1 && z < .2) flesh[i] = .5 } smooth(N, pos, 3, top, 10, .45)
  normals(a, tris, N, i => how[i] > 0 || pos[3 * i + 1] < .42); return made
}
