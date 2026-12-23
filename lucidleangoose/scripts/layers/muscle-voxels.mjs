// Which places are flesh, and of which muscle. The source has only the faces that can be seen from outside: a part alone is open, but all muscles and bones
// together are closed. So the generalised winding number (Jacobson and others 2013) of everything tells flesh from no flesh; far triangles count as dipoles in a
// tree (Barill and others 2018). Record: docs/people-body/body-sdf.md, "Muscles and tendons".
const { min, max, hypot, atan2, sqrt, PI } = Math, XYZ = [0, 1, 2]

/** parts: [{ points, triangles }] -> (x, y, z) => winding number of all their triangles together. */
export function windingOf(parts) {
  let n = 0; for (const p of parts) n += p.triangles.length / 3
  const T = new Float64Array(9 * n); let o = 0; for (const p of parts) for (const i of p.triangles) for (const r of XYZ) T[o++] = p.points[3 * i + r]
  const order = Uint32Array.from({ length: n }, (_, i) => i), mid = (t, r) => T[9 * t + r] + T[9 * t + 3 + r] + T[9 * t + 6 + r]
  const node = [], N = 11 // centre 3, area 3, far^2, first, count, left, right
  const build = (a, b) => {
    const id = node.length / N; let s = 0; const c = [0, 0, 0], A = [0, 0, 0], lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]
    for (let k = a; k < b; k++) { const q = 9 * order[k], e = XYZ.map((r) => T[q + 3 + r] - T[q + r]), f = XYZ.map((r) => T[q + 6 + r] - T[q + r]), v = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], w = hypot(...v) + 1e-15; s += w; for (const r of XYZ) { const m = mid(order[k], r); c[r] += (w * m) / 3; A[r] += v[r] / 2; lo[r] = min(lo[r], m); hi[r] = max(hi[r], m) } }
    for (const r of XYZ) c[r] /= s; let far = 0; for (let k = a; k < b; k++) for (let j = 0; j < 9; j += 3) { const q = 9 * order[k] + j; far = max(far, hypot(T[q] - c[0], T[q + 1] - c[1], T[q + 2] - c[2])) }
    node.push(...c, ...A, (2 * far) ** 2, a, b - a, -1, -1); if (b - a <= 8) return id
    const r = XYZ.reduce((m, k) => (hi[k] - lo[k] > hi[m] - lo[m] ? k : m), 0); order.subarray(a, b).sort((x, y) => mid(x, r) - mid(y, r)); const m = (a + b) >> 1, l = build(a, m), g = build(m, b); node[N * id + 9] = l; node[N * id + 10] = g; return id
  }
  if (n) build(0, n); const D = Float64Array.from(node), stack = new Int32Array(200)
  return (px, py, pz) => {
    let s = 0, top = 0; if (n) stack[top++] = 0
    while (top) {
      const i = N * stack[--top], X = D[i] - px, Y = D[i + 1] - py, Z = D[i + 2] - pz, r2 = X * X + Y * Y + Z * Z
      if (r2 > D[i + 6]) { s += (D[i + 3] * X + D[i + 4] * Y + D[i + 5] * Z) / (2 * r2 * sqrt(r2)); continue }
      if (D[i + 9] >= 0) { stack[top++] = D[i + 9]; stack[top++] = D[i + 10]; continue }
      for (let k = D[i + 7], e = k + D[i + 8]; k < e; k++) {
        const q = 9 * order[k], ax = T[q] - px, ay = T[q + 1] - py, az = T[q + 2] - pz, bx = T[q + 3] - px, by = T[q + 4] - py, bz = T[q + 5] - pz, cx = T[q + 6] - px, cy = T[q + 7] - py, cz = T[q + 8] - pz
        const la = sqrt(ax * ax + ay * ay + az * az), lb = sqrt(bx * bx + by * by + bz * bz), lc = sqrt(cx * cx + cy * cy + cz * cz)
        s += atan2(ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx), la * lb * lc + (ax * bx + ay * by + az * bz) * lc + (bx * cx + by * cy + bz * cz) * la + (cx * ax + cy * ay + cz * az) * lb)
      }
    }
    return s / (2 * PI)
  }
}
/** -> (x, y, z) => distance to the triangle (Ericson 2005, closest point). */
export function toTriangle([A, B, C]) {
  const e = XYZ.map((r) => B[r] - A[r]), f = XYZ.map((r) => C[r] - A[r])
  return (x, y, z) => {
    const px = x - A[0], py = y - A[1], pz = z - A[2], d1 = e[0] * px + e[1] * py + e[2] * pz, d2 = f[0] * px + f[1] * py + f[2] * pz
    const ee = e[0] * e[0] + e[1] * e[1] + e[2] * e[2], ef = e[0] * f[0] + e[1] * f[1] + e[2] * f[2], ff = f[0] * f[0] + f[1] * f[1] + f[2] * f[2]; let u, v
    const d3 = d1 - ee, d4 = d2 - ef, d5 = d1 - ef, d6 = d2 - ff, vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4
    if (d1 <= 0 && d2 <= 0) { u = 0; v = 0 } else if (d3 >= 0 && d4 <= d3) { u = 1; v = 0 } else if (vc <= 0 && d1 >= 0 && d3 <= 0) { u = d1 / (d1 - d3); v = 0 } else if (d6 >= 0 && d5 <= d6) { u = 0; v = 1 } else if (vb <= 0 && d2 >= 0 && d6 <= 0) { u = 0; v = d2 / (d2 - d6) } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { v = (d4 - d3) / (d4 - d3 + (d5 - d6)); u = 1 - v } else { const s = 1 / (va + vb + vc); u = vb * s; v = vc * s }
    return hypot(px - u * e[0] - v * f[0], py - u * e[1] - v * f[1], pz - u * e[2] - v * f[2])
  }
}
