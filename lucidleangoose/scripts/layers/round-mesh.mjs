/** Rounds a coarse closed mesh: Loop subdivision, so flat faces become a smooth surface. An open edge keeps its place. body-muscles-bake.mjs uses it. */
const key = (p, i) => [0, 1, 2].map((k) => Math.round(p[3 * i + k] * 1e6)).join()
/** One round. points: [x, y, z, ...], tri: indices of joined points. */
function loop(points, tri) {
  const n = points.length / 3, edges = new Map(), near = Array.from({ length: n }, () => new Set()), open = new Set(), id = (a, b) => (a < b ? a * n + b : b * n + a)
  for (let t = 0; t < tri.length; t += 3) for (let k = 0; k < 3; k++) { const a = tri[t + k], b = tri[t + ((k + 1) % 3)], c = tri[t + ((k + 2) % 3)], e = edges.get(id(a, b)) ?? { a, b, over: [] }; e.over.push(c); edges.set(id(a, b), e); near[a].add(b); near[b].add(a) }
  for (const e of edges.values()) if (e.over.length !== 2) { open.add(e.a); open.add(e.b) }
  const out = []
  for (let i = 0; i < n; i++) { const m = near[i].size, w = m === 3 ? 3 / 16 : 3 / (8 * m); for (let k = 0; k < 3; k++) { let s = 0; for (const j of near[i]) s += points[3 * j + k]; out.push(open.has(i) ? points[3 * i + k] : (1 - m * w) * points[3 * i + k] + w * s) } }
  for (const e of edges.values()) { e.i = out.length / 3; for (let k = 0; k < 3; k++) { const m = points[3 * e.a + k] + points[3 * e.b + k]; out.push(e.over.length === 2 ? 0.375 * m + 0.125 * (points[3 * e.over[0] + k] + points[3 * e.over[1] + k]) : m / 2) } }
  const faces = []
  for (let t = 0; t < tri.length; t += 3) { const [a, b, c] = [tri[t], tri[t + 1], tri[t + 2]], [ab, bc, ca] = [[a, b], [b, c], [c, a]].map(([p, q]) => edges.get(id(p, q)).i); faces.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca) }
  return [out, faces]
}
/** m: { points, triangles }. fine: length of an edge, m, that is fine enough. -> the same two, new. */
export function rounded(m, fine = 0.007) {
  const at = new Map(), points = [], to = []; for (let i = 0; i < m.points.length / 3; i++) { const k = key(m.points, i); if (!at.has(k)) { at.set(k, points.length / 3); points.push(...m.points.subarray(3 * i, 3 * i + 3)) } to.push(at.get(k)) }
  let p = points, t = []; for (let i = 0; i < m.triangles.length; i += 3) { const q = [0, 1, 2].map((k) => to[m.triangles[i + k]]); if (new Set(q).size === 3) t.push(...q) }
  // the mean over the surface, so that a few large flat faces count as much as they show
  const edge = () => { let s = 0, w = 0; for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => p.slice(3 * t[i + k], 3 * t[i + k] + 3)), [u, v, q] = [[a, b], [b, c], [c, a]].map(([g, h]) => Math.hypot(g[0] - h[0], g[1] - h[1], g[2] - h[2])), half = (u + v + q) / 2, area = Math.sqrt(Math.max(0, half * (half - u) * (half - v) * (half - q))); s += (area * (u + v + q)) / 3; w += area } return s / w }
  for (let i = 0; i < 2 && edge() > fine; i++) [p, t] = loop(p, t)
  return { points: Float32Array.from(p), triangles: Uint32Array.from(t) }
}
