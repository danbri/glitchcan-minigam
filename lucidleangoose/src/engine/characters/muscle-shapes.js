// Shape of the muscles in motion: the corners of their lattice follow the bones, and a belly gets thicker or thinner round its middle line until its
// volume is that of rest. So a muscle that gets shorter bulges. Plain numbers, no GPU. Record: docs/people-body/body-sdf.md, "Muscles and tendons".
const { sin, sqrt, min, max, hypot, abs, PI } = Math
/** Muscles with one middle line along the limb. The sheets of the trunk have none: they only follow the bones. */
export const BELLIES = Object.freeze(['shoulder', 'upper arm front', 'upper arm back', 'forearm', 'seat', 'thigh front', 'thigh inner', 'thigh back', 'calf', 'shin'])
const LEAST = 0.8, MOST = 1.25, TETS = [[0, 1, 3, 7], [0, 3, 2, 7], [0, 2, 6, 7], [0, 6, 4, 7], [0, 4, 5, 7], [0, 5, 1, 7]]
/** Volume of cell q of a lattice. P: 4 numbers for each corner, from corner `from` on. mirror: -1 for the left side. */
export function cellVolume(P, cell, q, from, mirror, count = null) {
  const c = (k) => 4 * (cell[8 * q + k] + from), a = c(0), e = c(7), x = P[a], y = P[a + 1], z = P[a + 2], sx = P[e] - x, sy = P[e + 1] - y, sz = P[e + 2] - z; let v = 0
  for (const t of TETS) { const b = c(t[1]), d = c(t[2]), ux = P[b] - x, uy = P[b + 1] - y, uz = P[b + 2] - z, wx = P[d] - x, wy = P[d + 1] - y, wz = P[d + 2] - z, det = mirror * ((uy * wz - uz * wy) * sx + (uz * wx - ux * wz) * sy + (ux * wy - uy * wx) * sz); if (count && det <= 0) count.turned++; v += det }
  return v / 6
}

/** lean: side shift of the neck, [m, from height, to height]. data: { groups, a: { corner, bone, share, cell, bricks } } of ana-body-muscles.bin. */
export function muscleShapes({ groups, lean = [0, 0, 1], a: { corner, bone, share, cell, bricks } }) {
  const corners = corner.length / 3, moved = new Float32Array(3 * corners), working = groups.filter((g) => BELLIES.includes(g.name))
  // For each belly: its middle at each height, and how far each corner is from it. A corner of two bellies takes the mean.
  const shares = new Uint8Array(corners), bellies = working.map((g) => {
    const rows = new Map(), mine = new Set()
    for (let b = g.first; b < g.first + g.count; b++) {
      const at = 3 * cell[8 * b], far = 3 * cell[8 * b + 7], e = [0, 1, 2].map((r) => (corner[far + r] - corner[at + r]) / 8), y = corner[at + 1]; for (let k = 0; k < 8; k++) mine.add(cell[8 * b + k])
      if (!rows.has(y)) rows.set(y, [0, 0, 0]); const s = rows.get(y)
      for (let z = 0; z < 8; z++) for (let q = 1; q < 8; q += 3) for (let x = 0; x < 8; x++) if (bricks[729 * b + x + 9 * (q + 9 * z)] < 0) { s[0] += corner[at] + x * e[0]; s[1] += corner[at + 2] + z * e[2]; s[2]++ }
    }
    const line = [...rows].filter(([, s]) => s[2]).sort((p, q) => p[0] - q[0]).map(([y, s]) => [y + 0.008, s[0] / s[2], s[1] / s[2]]), low = line[0][0], high = line.at(-1)[0]
    const middle = (y) => { let i = 0; while (i < line.length - 2 && line[i + 1][0] < y) i++; const [p, q] = [line[i], line[i + 1]], t = min(1, max(0, (y - p[0]) / (q[0] - p[0]))); return [p[1] + t * (q[1] - p[1]), p[2] + t * (q[2] - p[2])] }
    const list = [...mine], way = new Float32Array(2 * list.length)
    list.forEach((c, i) => { shares[c]++; const y = corner[3 * c + 1], m = middle(y), t = min(1, max(0, (y - low) / (high - low))), w = min(1, 1.6 * sin(PI * t)); way[2 * i] = w * (corner[3 * c] - m[0]); way[2 * i + 1] = w * (corner[3 * c + 2] - m[1]) })
    // every third cell with its share of flesh is enough for the volume
    const some = []; for (let b = g.first; b < g.first + g.count; b += 3) { let n = 0; for (let k = 0; k < 729; k += 5) if (bricks[729 * b + k] < 0) n++; if (n) some.push([b, n / 146]) }
    return { name: g.name, list, way, some, rest: 0, wide: [1, 1], error: [0, 0] }
  })
  for (const b of bellies) b.list.forEach((c, i) => { b.way[2 * i] /= shares[c]; b.way[2 * i + 1] /= shares[c] })
  function skin(M, out) {
    for (let side = 0; side < 2; side++) {
      moved.set(corner)
      for (const b of bellies) { const s = b.wide[side] - 1; if (s) for (let i = 0; i < b.list.length; i++) { const c = 3 * b.list[i]; moved[c] += s * b.way[2 * i]; moved[c + 2] += s * b.way[2 * i + 1] } }
      for (let i = 0; i < corners; i++) {
        const x = moved[3 * i], y = moved[3 * i + 1], t = min(1, max(0, (y - lean[1]) / (lean[2] - lean[1]))), z = (side ? -moved[3 * i + 2] : moved[3 * i + 2]) + lean[0] * t, o = 4 * (i + side * corners); let u = 0, v = 0, w = 0
        for (let k = 0; k < 4; k++) { const s = share[4 * i + k]; if (!s) continue; const m = 12 * bone[8 * i + 4 * side + k]; u += s * (M[m] * x + M[m + 1] * y + M[m + 2] * z + M[m + 3]); v += s * (M[m + 4] * x + M[m + 5] * y + M[m + 6] * z + M[m + 7]); w += s * (M[m + 8] * x + M[m + 9] * y + M[m + 10] * z + M[m + 11]) }
        out[o] = u / 255; out[o + 1] = v / 255; out[o + 2] = w / 255
      }
    }
  }
  const volume = (b, P, side) => { let v = 0; for (const [q, n] of b.some) v += n * cellVolume(P, cell, q, side * corners, side ? -1 : 1); return v }
  { const P = new Float32Array(4 * corners); for (let i = 0; i < corners; i++) P.set(corner.subarray(3 * i, 3 * i + 3), 4 * i); for (const b of bellies) b.rest = volume(b, P, 0) }
  return {
    corners, bellies,
    /** Writes 4 numbers for each corner to `out`: the right side, then the left side. M: 12 numbers for each matrix. keep: false: the bones only. One round
     * for each picture is enough in motion, because the widths stay from the last picture; more rounds only when the volume is far off. */
    place(M, out, keep = true, rounds = 4) {
      const size = hypot(M[12], M[16], M[20]) ** 3 // the figure can be larger or smaller than at rest
      if (!keep) for (const b of bellies) b.wide = [1, 1]
      for (let round = 0; round < rounds; round++) {
        skin(M, out); if (!keep) break
        let far = 0; for (const b of bellies) for (const s of [0, 1]) { const r = b.rest * size / max(1e-9, volume(b, out, s)); b.error[s] = 1 / r - 1; far = max(far, abs(b.error[s])); b.wide[s] = min(MOST, max(LEAST, b.wide[s] * sqrt(min(1.3, max(0.7, r))))) }
        if (far < 0.03) break
      }
      return out
    },
  }
}
