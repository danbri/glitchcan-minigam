// The watch of Ana: a leather strap that follows the skin of her left wrist, and a small steel case on its outer side. Its own part of the body mesh (number 6), layer "jewellery".
// The place of the strap comes from the mesh itself, so it fits each body. Pure data, tests/ana-watch.test.js.
const AROUND = 48, ROUND = 32, HIGH = 32 // mm over the wrist joint
const LEATHER = [0.062, 0.03, 0.017], STEEL = [0.46, 0.45, 0.43], DIAL = [0.72, 0.7, 0.64], DARK = [0.03, 0.03, 0.035]
export const WATCH_PART = 6
/** Kind of surface, in the byte that is the distance to the hem for the shirt. */
export const KIND = { leather: 0, dial: 50, steel: 100 }

/** Strap from side to side: [along the arm, over the skin, normal along, normal out], mm. */
const STRAP = [[-7, 0, -1, 0], [-7, 1.2, -0.9, 0.44], [-6, 1.9, -0.3, 0.95], [0, 2.1, 0, 1], [6, 1.9, 0.3, 0.95], [7, 1.2, 0.9, 0.44], [7, 0, 1, 0]]
/** Case from the skin to the rim of the dial: [radius, height, normal out, normal up], mm. */
const CASE = [[12.6, -4, 1, 0], [13.6, 0, 1, 0], [13.6, 3.4, 0.95, 0.3], [12.7, 4.8, 0.5, 0.87], [11.4, 5, -0.2, 0.98], [11.2, 4.4, -0.9, 0.4]]

/** mesh: { pos, bone, wt, part, index }, positions in units of the body; size: metres for one unit; wrist: the right wrist joint at rest. Gives { count, points: [{ p, n, tint, kind, from }], index }; from: the point of the mesh whose bones it follows. */
export function watch({ pos, part, index }, size, wrist) {
  const mm = 1000 * size, at = (i) => [pos[3 * i] * mm, pos[3 * i + 1] * mm, pos[3 * i + 2] * mm], y0 = wrist[1] * mm + HIGH, side = -1
  const near = [], cuts = [[], [], []], levels = [y0 - 7, y0, y0 + 7]
  for (let t = 0; t < index.length; t += 3) {
    if (part[index[t]] !== 1) continue
    const c = [at(index[t]), at(index[t + 1]), at(index[t + 2])]; if (c[0][2] * side < 0) continue
    for (const [l, y] of levels.entries()) for (let k = 0; k < 3; k++) { const a = c[k], b = c[(k + 1) % 3]; if ((a[1] - y) * (b[1] - y) < 0) { const f = (y - a[1]) / (b[1] - a[1]); cuts[l].push([a[0] + f * (b[0] - a[0]), a[2] + f * (b[2] - a[2])]) } }
    for (let k = 0; k < 3; k++) if (Math.abs(c[k][1] - y0) < 22) near.push([index[t + k], c[k]])
  }
  const cut = cuts[1]; if (cuts.some((c) => c.length < 12)) return { count: 0, points: [], index: [] }
  const lo = [0, 1].map((k) => Math.min(...cut.map((c) => c[k]))), hi = [0, 1].map((k) => Math.max(...cut.map((c) => c[k]))), mid = [0, 1].map((k) => (lo[k] + hi[k]) / 2)
  // How far the skin goes out in each direction, at both edges and in the middle: a strap is tight, so it takes the hull of each cut and not each hollow.
  const rings = cuts.map((cut) => {
    const far = Array.from({ length: AROUND }, (_, i) => { const a = (2 * Math.PI * i) / AROUND, d = [Math.cos(a), Math.sin(a)]; return Math.max(...cut.map((c) => (c[0] - mid[0]) * d[0] + (c[1] - mid[1]) * d[1])) })
    return far.map((_, i) => { let r = Infinity; for (let j = 0; j < AROUND; j++) { const c = Math.cos((2 * Math.PI * (i - j)) / AROUND); if (c > 0.2) r = Math.min(r, far[j] / c) } return r + 0.2 })
  })
  const ring = rings[1], skin = (j, y) => { const o = rings[y < 0 ? 0 : 2][j], t = Math.abs(y) / 7; return ring[j] + (o - ring[j]) * t }
  const close = (p) => near.reduce((best, [i, q]) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; return d < best[1] ? [i, d] : best }, [0, Infinity])[0]
  const points = [], tri = [], put = (p, n, tint, kind, from) => { const l = Math.hypot(...n) || 1; return points.push({ p: p.map((v) => v / mm), n: n.map((v) => v / l), tint, kind, from }) - 1 }
  for (let i = 0; i <= AROUND; i++) {
    const j = i % AROUND, a = (2 * Math.PI * j) / AROUND, d = [Math.cos(a), Math.sin(a)], r = ring[j], from = close([mid[0] + d[0] * r, y0, mid[1] + d[1] * r])
    for (const [y, out, ny, no] of STRAP) put([mid[0] + d[0] * (skin(j, y) + out), y0 + y, mid[1] + d[1] * (skin(j, y) + out)], [d[0] * no, ny, d[1] * no], LEATHER, KIND.leather, from)
  }
  const strip = (first, rows, wide) => { for (let i = 0; i < rows; i++) for (let k = 0; k + 1 < wide; k++) { const a = first + i * wide + k, b = a + wide; tri.push(a, a + 1, b, a + 1, b + 1, b) } }
  strip(0, AROUND, STRAP.length)
  // the case lies on the outer side of the wrist
  const top = ring[Math.round((side > 0 ? 0.25 : 0.75) * AROUND)], o = [mid[0], y0, mid[1] + side * (top + 0.8)], from = close(o), place = (r, a, h) => [o[0] + r * Math.cos(a), o[1] + r * Math.sin(a), o[2] + side * h]
  const first = points.length; for (let i = 0; i <= ROUND; i++) { const a = (2 * Math.PI * i) / ROUND; for (const [r, h, no, nu] of CASE) put(place(r, a, h), [Math.cos(a) * no, Math.sin(a) * no, side * nu], STEEL, KIND.steel, from) } strip(first, ROUND, CASE.length)
  const flat = (list, h, tint) => { const c = put([list.reduce((s, q) => s + q[0], 0) / list.length, list.reduce((s, q) => s + q[1], 0) / list.length, o[2] + side * h], [0, 0, side], tint, KIND.dial, from), edge = list.map((q) => put([q[0], q[1], o[2] + side * h], [0, 0, side], tint, KIND.dial, from)); edge.forEach((e, i) => tri.push(c, edge[(i + 1) % edge.length], e)) }
  flat(Array.from({ length: ROUND }, (_, i) => place(11.3, (2 * Math.PI * i) / ROUND, 0)), 4.3, DIAL)
  const hand = (a, long, wide, h) => { const c = [Math.cos(a), Math.sin(a)], q = [-c[1], c[0]]; flat([[-1.5, -1], [long, -1], [long, 1], [-1.5, 1]].map(([u, v]) => [o[0] + c[0] * u + (q[0] * v * wide) / 2, o[1] + c[1] * u + (q[1] * v * wide) / 2]), h, DARK) }
  hand(2.5, 6, 1, 4.5); hand(0.75, 8.6, 0.7, 4.6); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, c = [Math.cos(a), Math.sin(a)]; flat([[9.2, -0.25], [10.5, -0.25], [10.5, 0.25], [9.2, 0.25]].map(([u, v]) => [o[0] + c[0] * u - c[1] * v, o[1] + c[1] * u + c[0] * v]), 4.45, DARK) }
  return { count: points.length, points, index: tri }
}
