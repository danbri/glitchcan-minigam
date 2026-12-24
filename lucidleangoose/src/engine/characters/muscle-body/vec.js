// Small vectors and turns for the reference of the muscle body (solve.js). Rows first in a matrix: r[row][column].
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.sqrt(dot(a, a))
export const unit = (a) => { const l = len(a); return l > 1e-12 ? mul(a, 1 / l) : [0, 1, 0] }
export const mv = (m, v) => [dot(m[0], v), dot(m[1], v), dot(m[2], v)], tmv = (m, v) => add(add(mul(m[0], v[0]), mul(m[1], v[1])), mul(m[2], v[2]))
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x)
export const EYE = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
/** r after a turn q about its own axis k (0 x, 1 y, 2 z). */
export function turn(r, k, q) {
  const s = Math.sin(q), c = Math.cos(q), i = (k + 1) % 3, j = (k + 2) % 3
  return r.map((row) => { const o = [...row]; o[i] = c * row[i] + s * row[j]; o[j] = c * row[j] - s * row[i]; return o })
}
/** Turns as [w, x, y, z]. */
export const qmat = ([w, x, y, z]) => [[1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]]
export function qturn([a, b, c, e], d) {
  const l = len(d), s = l > 1e-9 ? Math.sin(l / 2) / l : 0.5, w = l > 1e-9 ? Math.cos(l / 2) : 1, [x, y, z] = mul(d, s)
  const r = [w * a - x * b - y * c - z * e, w * b + x * a + y * e - z * c, w * c - x * e + y * a + z * b, w * e + x * c - y * b + z * a], n = 1 / Math.hypot(...r)
  return r.map((v) => v * n)
}
/** The nearest points of two lines p1 q1 and p2 q2. */
export function nearest(p1, q1, p2, q2) {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), den = a * e - b * b
  let s = den > 1e-10 * a * e + 1e-18 ? clamp((b * f - c * e) / den, 0, 1) : 0.5, t = e > 1e-14 ? (b * s + f) / e : 0
  if (!(t >= 0 && t <= 1)) { t = clamp(t, 0, 1); s = a > 1e-14 ? clamp((b * t - c) / a, 0, 1) : 0 }
  return [add(p1, mul(d1, s)), add(p2, mul(d2, t))]
}
