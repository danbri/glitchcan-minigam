// The plain clay form under clothes that are away: the cloth of the source mesh with its folds, collar, cuffs and belt line smoothed out. It is not her body.
// Skin points stay where they are, so the form meets the neck, forearms and ankles. Volume-keeping smoothing: G. Taubin, "A signal processing approach to fair surface design", 1995.

/** pos: points (m). index: triangles. cloth: (i) => is this point cloth? Returns { pos, nor } with the same order of points. */
export function clayForm(pos, index, cloth, { passes = 120, depth = 0.008, reach = 6 } = {}) {
  const n = pos.length / 3, of = new Int32Array(n), found = new Map(), first = []
  for (let i = 0; i < n; i++) { // points on a seam of the picture are one point
    const key = [0, 1, 2].map((k) => Math.round(pos[3 * i + k] * 5000)).join()
    if (!found.has(key)) { found.set(key, first.length); first.push(i) }
    of[i] = found.get(key)
  }
  const m = first.length, links = Array.from({ length: m }, () => new Set()), free = new Float32Array(m).fill(1)
  for (let j = 0; j < index.length; j += 3) {
    const t = [of[index[j]], of[index[j + 1]], of[index[j + 2]]]
    for (let k = 0; k < 3; k++) if (t[k] !== t[(k + 1) % 3]) { links[t[k]].add(t[(k + 1) % 3]); links[t[(k + 1) % 3]].add(t[k]) }
  }
  for (let i = 0; i < n; i++) if (!cloth(i)) free[of[i]] = 0
  const near = links.map((s) => Uint32Array.from(s))
  // How far a point is from the skin, in steps: the form goes under the cloth slowly.
  const ring = new Uint8Array(m).fill(reach); for (let i = 0; i < m; i++) if (!free[i]) ring[i] = 0
  for (let r = 0; r < reach; r++) for (let i = 0; i < m; i++) for (const o of near[i]) ring[i] = Math.min(ring[i], ring[o] + 1)
  let p = new Float32Array(3 * m), q = new Float32Array(3 * m)
  first.forEach((i, j) => p.set(pos.subarray(3 * i, 3 * i + 3), 3 * j))
  for (let step = 0; step < 2 * passes; step++) {
    const by = step % 2 ? -0.515 : 0.5; q.set(p)
    for (let i = 0; i < m; i++) if (free[i] && near[i].length) for (let k = 0; k < 3; k++) {
      let s = 0; for (const o of near[i]) s += p[3 * o + k]
      q[3 * i + k] = p[3 * i + k] + by * (s / near[i].length - p[3 * i + k])
    }
    ;[p, q] = [q, p]
  }
  const nn = new Float32Array(3 * m)
  for (let j = 0; j < index.length; j += 3) {
    const [a, b, c] = [3 * of[index[j]], 3 * of[index[j + 1]], 3 * of[index[j + 2]]], u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[c + k] - p[a + k])
    const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    for (const o of [a, b, c]) for (let k = 0; k < 3; k++) nn[o + k] += w[k]
  }
  const out = { pos: new Float32Array(3 * n), nor: new Float32Array(3 * n) }
  for (let i = 0; i < n; i++) {
    const j = of[i], l = Math.hypot(nn[3 * j], nn[3 * j + 1], nn[3 * j + 2]) || 1, d = depth * ring[j] / reach
    for (let k = 0; k < 3; k++) { out.nor[3 * i + k] = nn[3 * j + k] / l; out.pos[3 * i + k] = p[3 * j + k] - d * out.nor[3 * i + k] }
  }
  return out
}
