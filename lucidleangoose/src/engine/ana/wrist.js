// The light goes over the wrist without a line. Hand and forearm come from two meshes: the hand has an extra point in the middle of each edge of the arm, and its normal was up to 16 degrees from that of the edge.
// These points take the normal of the edge, and the normals of the skin become smooth up to 20 mm from the border. No point moves. Test: tests/wrist.test.js. Record: docs/people-body/hands.md.
const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

/** The open edges of the skin near the height y (m), for both arms: { free: [[a, b, third point]], of: first point at each place, tris } */
export function border({ pos, flesh, n }, tris, y, side) {
  const key = i => [0, 1, 2].map(k => Math.round(pos[3 * i + k] * 1e5)).join(), seen = new Map(), of = new Map(), near = [], edges = new Map()
  const same = i => { if (!of.has(i)) { const k = key(i); if (!seen.has(k)) seen.set(k, i); of.set(i, seen.get(k)) } return of.get(i) }
  for (let j = 0; j < tris.length; j += 3) {
    const t = [tris[j], tris[j + 1], tris[j + 2]]; if (!t.every(i => i < n && flesh[i] >= .5 && side * pos[3 * i + 2] > .1 && Math.abs(pos[3 * i + 1] - y) < .06)) continue
    near.push(t); for (let e = 0; e < 3; e++) { const a = same(t[e]), b = same(t[(e + 1) % 3]), k = a < b ? a + '_' + b : b + '_' + a; edges.has(k) ? edges.set(k, null) : edges.set(k, [a, b, same(t[(e + 2) % 3])]) }
  }
  return { free: [...edges.values()].filter(e => e && Math.abs(pos[3 * e[0] + 1] - y) < .035 && Math.abs(pos[3 * e[1] + 1] - y) < .035), of, near }
}

/** a: arrays of the dressed mesh (pos, nor, flesh, n), changed in place. tris: all triangles. y: height of the wrist, m. */
export function softWrist(a, tris, y) {
  const { pos, nor } = a, P = i => pos.subarray(3 * i, 3 * i + 3), high = e => P(e[2])[1] > (P(e[0])[1] + P(e[1])[1]) / 2
  for (const side of [1, -1]) {
    const { free, of, near } = border(a, tris, y, side), arm = free.filter(high), hand = free.filter(e => !high(e)); if (!arm.length || !hand.length) continue
    const beside = new Map(), join = (i, j) => { (beside.get(i) ?? beside.set(i, new Set()).get(i)).add(j); (beside.get(j) ?? beside.set(j, new Set()).get(j)).add(i) }, now = new Map(), on = new Map(), rim = new Set(arm.flatMap(e => [e[0], e[1]]))
    for (const t of near) for (let e = 0; e < 3; e++) join(of.get(t[e]), of.get(t[(e + 1) % 3]))
    for (const i of new Set(hand.flatMap(e => [e[0], e[1]]))) { // the place of each extra point on its edge of the arm
      if (rim.has(i)) continue; let best = [.0005]
      for (const [u, v] of arm) { const p = P(i), s = P(u), d = P(v).map((x, k) => x - s[k]), q = Math.min(1, Math.max(0, d.reduce((t, x, k) => t + x * (p[k] - s[k]), 0) / d.reduce((t, x) => t + x * x, 1e-12))), h = Math.hypot(...[0, 1, 2].map(k => s[k] + q * d[k] - p[k])); if (h < best[0]) best = [h, u, v, q] }
      if (best.length > 1) { on.set(i, best); join(i, best[1]); join(i, best[2]) }
    }
    const unit = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l) }, far = i => Math.min(...arm.map(([u]) => Math.hypot(...[0, 1, 2].map(k => P(u)[k] - P(i)[k])))), share = new Map()
    for (const i of beside.keys()) { now.set(i, unit([...nor.subarray(3 * i, 3 * i + 3)])); share.set(i, 1 - step(.008, .02, far(i))) }
    const between = ([, u, v, q]) => unit(now.get(u).map((x, k) => x * (1 - q) + now.get(v)[k] * q))
    for (let round = 0; round < 6; round++) {
      const next = new Map()
      for (const [i, l] of beside) { const s = .6 * share.get(i); if (!s) continue; const m = [0, 0, 0]; for (const j of l) now.get(j).forEach((x, k) => { m[k] += x / l.size }); next.set(i, unit(now.get(i).map((x, k) => x * (1 - s) + m[k] * s))) }
      for (const [i, v] of next) now.set(i, v); for (const [i, b] of on) now.set(i, between(b))
    }
    for (const [i, first] of of) if (now.has(first) && (share.get(first) || on.has(first))) nor.set(now.get(first), 3 * i)
  }
  return a
}
