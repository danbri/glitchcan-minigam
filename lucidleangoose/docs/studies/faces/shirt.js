// The shirt of Ana's source mesh has no cloth under the old hair: the back of the collar, the top of the back and a strip on the left shoulder are absent.
// This file makes that cloth: a yoke from the edge of the hole to the neck, a collar round the back that joins the two front points, and the strip.
// Colours come from the shirt picture at the mirrored place on the other side of the edge. Record: docs/people-body/skin.md, "Faults that were found".
import * as T from '../../../../trees/vendor/three.module.min.js'
const mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => [0, 1, 2].map(k => mix(a[k], b[k], t)), step = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const CHEST = 1, HEAD = 16

/** Edges that only one triangle has, as closed lines of point numbers. top: only points above this height. */
export function edges(pos, tris, top) {
  const first = new Map(), id = i => { const k = [0, 1, 2].map(q => Math.round(pos[3 * i + q] * 2500)).join(); if (!first.has(k)) first.set(k, i); return first.get(k) }, count = new Map(), next = {}
  for (let j = 0; j < tris.length; j += 3) for (let q = 0; q < 3; q++) { const u = id(tris[j + q]), v = id(tris[j + (q + 1) % 3]), e = Math.min(u, v) + '_' + Math.max(u, v); count.has(e) ? count.get(e).push([u, v]) : count.set(e, [[u, v]]) }
  for (const l of count.values()) if (l.length === 1 && pos[3 * l[0][0] + 1] > top) (next[l[0][0]] ??= []).push(l[0][1])
  const seen = new Set(), out = []; for (const s in next) { if (seen.has(+s)) continue; let c = +s; const l = []; while (c !== undefined && !seen.has(c) && next[c]) { seen.add(c); l.push(c); c = next[c].find(x => !seen.has(x)) } out.push(l) } return out
}
/** Least area triangles for a small closed line. */
function web(P) {
  const n = P.length, area = (i, j, k) => { const u = P[j].map((v, q) => v - P[i][q]), v = P[k].map((v, q) => v - P[i][q]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) + .02 * (far(P[i], P[k]) + far(P[i], P[j]) + far(P[j], P[k])) ** 2 }, W = P.map(() => Array(n).fill(0)), K = P.map(() => Array(n).fill(0)), out = []
  for (let d = 2; d < n; d++) for (let i = 0; i + d < n; i++) { let best = 1e9; for (let k = i + 1; k < i + d; k++) { const w = W[i][k] + W[k][i + d] + area(i, k, i + d); if (w < best) { best = w; K[i][i + d] = k } } W[i][i + d] = best }
  const go = (i, j) => { if (j - i < 2) return; const k = K[i][j]; out.push([i, k, j]); go(i, k); go(k, j) }; go(0, n - 1); return out
}
/** Colour (linear) of the shirt picture at a place on the shirt. */
function painter(image, a, tris) {
  if (!image) return () => [.72, .55, .40]; const N = 512, c = new OffscreenCanvas(N, N).getContext('2d'); c.drawImage(image, 0, 0, N, N); const d = c.getImageData(0, 0, N, N).data, list = []
  for (const i of new Set(tris)) if (a.pos[3 * i + 1] > 1.22) { const x = ((a.uv[2 * i] % 1 + 1) % 1 * N) | 0, y = ((a.uv[2 * i + 1] % 1 + 1) % 1 * N) | 0, o = 4 * (y * N + x), q = [0, 1, 2].map(k => (d[o + k] / 255) ** 2.2); if (q[0] > .32 && q[1] > .2) list.push([a.pos[3 * i], a.pos[3 * i + 1], a.pos[3 * i + 2], ...q]) } // only the light cloth: no hair, belt or deep fold
  return p => { let w = 0; const s = [0, 0, 0]; for (const l of list) { const f = Math.exp(-(((l[0] - p[0]) ** 2 + (l[1] - p[1]) ** 2 + (l[2] - p[2]) ** 2) / .022 ** 2)) + 1e-9; w += f; for (let k = 0; k < 3; k++) s[k] += f * l[3 + k] } return s.map(v => v / w) }
}
/** a: arrays of figure.js. tris: triangles of the clothes that stay. neck(angle, y): distance from the neck axis to the skin. axis: [x, z]. Returns the new arrays and triangles, or null. */
export function closeShirt(a, tris, neck, axis, image) {
  const lines = edges(a.pos, tris, 1.34), at = i => [a.pos[3 * i], a.pos[3 * i + 1], a.pos[3 * i + 2]], ring = lines.find(l => l.length > 50); if (!ring) return null; { const f = [.057, 1.428, -.016]; let b = 0; ring.forEach((i, k) => { if (far(at(i), f) < far(at(ring[b]), f)) b = k }); ring.push(...ring.splice(0, b)); if (at(ring[8])[2] < f[2]) ring.reverse() }
  const paint = painter(image, a, tris), old = i => { const m = new Map(); for (let j = 6 * i; j < 6 * i + 6; j++) if (a.wt[j]) m.set(a.bone[j], a.wt[j]); return m }, blend = (p, q, t) => { const m = new Map(); for (const [b, w] of p) m.set(b, w * (1 - t)); for (const [b, w] of q) m.set(b, (m.get(b) ?? 0) + w * t); return m }
  const P = [], C = [], W = [], out = [], put = (p, c, w) => { P.push(p); C.push(c); W.push(w); return P.length - 1 }, quad = (p, q, r, s) => out.push(p, q, r, r, q, s)
  const near = p => { let b = 0; ring.forEach((i, k) => { if (far(at(i), p) < far(at(ring[b]), p)) b = k }); return b }, R = [[.022, 1.457, .047], [.019, 1.508, .051], [.030, 1.472, .088]].map(near), L = [[.047, 1.462, -.055], [.044, 1.505, -.068], [.046, 1.461, -.092]].map(near), from = R[2], to = L[2]
  if (to <= from) return null
  // the way round the neck: one column for each point of the edge
  const n = to - from, still = new Map([[CHEST, .88], [HEAD, .12]]), ang = p => Math.atan2(p[2] - axis[1], -(p[0] - axis[0])), a0 = ang(at(ring[R[0]])), a1 = ang(at(ring[L[0]])), rows = 12, grid = [], band = []
  for (let k = 0; k <= n; k++) {
    const i = ring[from + k], p = at(i), t = k / n, e = 1 - step(0, .16, Math.min(t, 1 - t)), side = t < .5 ? R : L, A = mix(a0, a1, t), rear = Math.cos(A), dir = [-Math.cos(A), 0, Math.sin(A)], spot = (r, y) => [axis[0] + dir[0] * r, y, axis[1] + dir[2] * r], y0 = 1.466 + .020 * Math.max(0, rear), r0 = neck(A, y0 + .015) + .007
    const S = mix3(spot(r0, y0), at(ring[side[0]]), e), F = mix3(spot(r0 + .004, y0 + .040 - .004 * rear), at(ring[side[1]]), e), H = mix3(spot(r0 + .032, y0 - .004), at(ring[side[2]]), e), wS = blend(still, old(ring[side[0]]), e), wH = blend(still, old(ring[side[2]]), e)
    const col = [], len = far(p, S), away = [p[0] - S[0], 0, p[2] - S[2]], al = Math.hypot(...away) || 1; for (let j = 0; j <= rows; j++) { const u = j / rows, q = mix3(p, S, u); q[1] = mix(p[1], S[1], u ** 1.45) + .004 * Math.sin(Math.PI * u) * (1 - e); const m = [p[0] + away[0] / al * len * u * .9, p[1] - .35 * len * u, p[2] + away[2] / al * len * u * .9]; col.push(put(q, paint(m), blend(old(i), wS, step(0, 1, u)))) } grid.push(col)
    const c = [], shade = paint([p[0] + away[0] / al * .03, p[1] - .02, p[2] + away[2] / al * .03]); for (let j = 0; j <= 4; j++) c.push(put(mix3(S, F, j / 4), shade.map(v => v * mix(.72, 1, j / 4)), wS)); const top = mix3(F, H, .12); top[1] = Math.max(F[1], H[1]) + .0025; c.push(put(top, shade, wS)); for (let j = 1; j <= 6; j++) { const u = j / 6, q = mix3(top, H, u); const o = .005 * Math.sin(Math.PI * u); q[0] += dir[0] * o; q[1] += o; q[2] += dir[2] * o; c.push(put(q, shade, blend(wS, wH, u))) } band.push(c) }
  for (const g of [grid, band]) for (let k = 0; k < n; k++) for (let j = 0; j + 1 < g[0].length; j++) quad(g[k][j], g[k + 1][j], g[k][j + 1], g[k + 1][j + 1])
  // the corner between the new collar and each front point, and the small holes
  const patch = l => { const c = l.map(i => put(at(i), paint(at(i)), old(i))); for (const t of web(l.map(at))) out.push(...t.map(k => c[k])) }
  patch(ring.slice(R[1], R[2] + 1)); patch(ring.slice(L[2], L[1] + 1)); for (const l of lines) if (l !== ring && l.length > 3 && l.length < 40) patch(l)
  // normals: mean of the triangles at a place, out of the body
  const m = P.length, N = P.map(() => [0, 0, 0]), key = p => p.map(v => Math.round(v * 5e3)).join(), same = new Map(), mid = [axis[0], 1.40, axis[1]]
  for (let j = 0; j < out.length; j += 3) { const [p, q, r] = [out[j], out[j + 1], out[j + 2]], u = P[q].map((v, k) => v - P[p][k]), v = P[r].map((v, k) => v - P[p][k]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], o = P[p].map((v, k) => v - mid[k]); if (c[0] * o[0] + c[1] * o[1] + c[2] * o[2] < 0) { [out[j + 1], out[j + 2]] = [r, q]; for (let k = 0; k < 3; k++) c[k] *= -1 } for (const i of [p, q, r]) for (let k = 0; k < 3; k++) N[i][k] += c[k] }
  // the points on the edge take the normal of the shirt, so that no line shows
  for (const l of lines) for (const i of l) same.set(key(at(i)), i); P.forEach((p, i) => { const e = same.get(key(p)); if (e !== undefined) N[i] = [0, 1, 2].map(k => a.nor[3 * e + k]); const s = Math.hypot(...N[i]) || 1; N[i] = N[i].map(v => v / s) })
  const more = (v, k, f) => { const o = new v.constructor(k * (a.n + m)); o.set(v.subarray(0, k * a.n)); for (let i = 0; i < m; i++) f(i, o, k * (a.n + i)); return o }, sorted = W.map(w => { const s = [...w].filter(x => x[1] > .002).sort((p, q) => q[1] - p[1]).slice(0, 6), t = s.reduce((p, q) => p + q[1], 0); return s.map(([b, v]) => [b, v / t]) })
  const v3 = src => (i, o, at) => o.set(src[i], at), next = { pos: more(a.pos, 3, v3(P)), nor: more(a.nor, 3, v3(N)), uv: more(a.uv, 2, () => 0), tint: more(a.tint, 3, v3(C)), flesh: more(a.flesh, 1, () => 0), bone: more(a.bone, 6, (i, o, at) => sorted[i].forEach(([b], k) => { o[at + k] = b })), wt: more(a.wt, 6, (i, o, at) => sorted[i].forEach(([, v], k) => { o[at + k] = v })) }
  const tri = out.map(i => i + a.n); next.n = a.n + m; return { arrays: next, tri }
}
/** Is this point of the old mesh a part of the old head? l: material of its triangle. The back of the collar shares that part of the picture. */
export function isHead(a, who, l, i) { const F = who.form === 'F', neck = 1.383 + who.shape[0] * .001 + .082; const y = a.pos[3 * i + 1], x = a.pos[3 * i], z = a.pos[3 * i + 2]; if (l >= 8 || y < neck - .03 || Math.hypot(x, z) > .19) return false; if (l === -1) return who.look && y > neck + .02 && Math.hypot(a.tint[3 * i] - .62 * (who.skin?.[0] ?? 1), 0) < .02 && Math.hypot(x + .008, z) < .075
      if (!F) return l === 1 || l === 2; if (who.look) return l === 0; const u = a.uv[2 * i], v = a.uv[2 * i + 1]; return !who.hair && l === 0 && u > .425 && u < .592 && v > .795 && !(u < .43 && v > .71875) && y > neck && (y > neck + .075 || Math.hypot(x + .008, z) < .072) }
/** Put the new cloth on the mesh. keep, groups: the triangle list of head.js. face: the head, for the size of the neck. */
/** The neck of a head: its axis [x, z] and the distance to the skin. */
export function neckOf(face) {
  const r = face.rest, ax = [0, 0]; let k = 0; const pts = []; for (let i = 0; i < face.n; i++) if (r[3 * i + 1] > 1.42 && r[3 * i + 1] < 1.53 && r[3 * i] < .03) pts.push([r[3 * i], r[3 * i + 1], r[3 * i + 2]])
  for (const p of pts) if (p[1] < 1.50) { ax[0] += p[0]; ax[1] += p[2]; k++ } ax[0] /= k; ax[1] /= k
  const neck = (A, y) => { let best = .045; for (const p of pts) if (Math.abs(p[1] - y) < .03) { const u = -(p[0] - ax[0]), v = p[2] - ax[1], d = Math.hypot(u, v); if ((u * Math.cos(A) + v * Math.sin(A)) / d > .96) best = Math.max(best, d) } return Math.min(best, .085) }
  return { neck, ax }
}
export function mendShirt(mesh, keep, groups, face) {
  const a = mesh.userData, g = mesh.geometry, { neck, ax } = neckOf(face), seen = groups.flatMap(([s, n]) => keep.slice(s, s + n)), made = closeShirt(a, seen, neck, ax, mesh.material[0].map?.image); if (!made) return; Object.assign(a, made.arrays); const put = (n, v, k) => { const b = new T.BufferAttribute(v, k); if (n !== 'uv' && n !== 'color') b.setUsage(T.DynamicDrawUsage); g.setAttribute(n, b) }; put('position', a.pos.slice(), 3); put('normal', a.nor.slice(), 3); put('uv', a.uv, 2); put('color', a.tint, 3)
  a.lists.push([-1, made.tri]); groups.push([keep.length, made.tri.length, made.tri.length]); for (const i of made.tri) keep.push(i); mesh.material.push(new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: T.DoubleSide }))
}
