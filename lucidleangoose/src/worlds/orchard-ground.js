// The ground of the orchard: grass, flowers, a stool and a basket. Metres, y up. Twelve numbers for each corner: place 3, normal 3, colour 3 (as on a screen), material, 0, 0.
// Materials: 0 ground, 1 bark, 2 leaf, 3 apple, 4 wood and willow, 5 grass. The trees come from another file with the same corners (place-orchard.js).
const { PI, cos, sin, sqrt, hypot } = Math, tau = 2 * PI, up = [0, 1, 0]
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), scale = (a, k) => a.map((x) => x * k), unit = (a) => scale(a, 1 / (hypot(...a) || 1))
const cross = ([x, y, z], [i, j, k]) => [y * k - z * j, z * i - x * k, x * j - y * i], radial = (r, y, a) => [r * cos(a), y, r * sin(a)]

/** middle: she stands here. basket: { x, z, bottom, top, baseRadius, radius, rim }. */
export function ground(basket, blades = 15000) {
  let seed = 3592, mat = 0
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296, vary = () => rand() * 2 - 1
  const data = [], indices = []
  const vertex = (p, n, c) => data.push(...p, ...n, ...c, mat, 0, 0) / 12 - 1
  const quad = (a, b, c, d) => indices.push(a, b, c, c, d, a)
  function tube(a, b, r, s, col, steps = 7) {
    const axis = unit(add(b, a, -1)), u = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : up)), v = cross(axis, u), start = data.length / 12
    for (let i = 0; i < steps; i++) {
      const t = (tau * i) / steps, n = add(scale(u, cos(t)), v, sin(t)); vertex(add(a, n, r), n, col); vertex(add(b, n, s), n, col)
      const j = start + 2 * i, k = start + 2 * ((i + 1) % steps); quad(j, k, k + 1, j + 1)
    }
  }
  function board(c, size, col) {
    for (let i = 0; i < 3; i++) for (const sign of [-1, 1]) {
      const n = [0, 0, 0]; n[i] = sign; const o = add(c, n, size[i] / 2)
      quad(...[[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => { const p = o.slice(); p[(i + 1) % 3] += (u * size[(i + 1) % 3]) / 2; p[(i + 2) % 3] += (v * size[(i + 2) % 3]) / 2; return vertex(p, n, col) }))
    }
  }
  board([0, -0.05, 0], [160, 0.1, 160], [0.5, 0.52, 0.25])
  // Grass, mown short where she stands and on the way between the rows. Each blade is one bent triangle pair; the light comes on it as on the ground, so the normal is nearly up.
  mat = 5
  for (let i = 0; i < blades; i++) {
    const r = 8.5 * rand() ** 0.72, a = tau * rand(), p = radial(r, 0, a), mown = Math.min(1, Math.max(0, (hypot(p[0], p[2] * 0.8) - 0.75) / 1.1))
    const h = (0.022 + 0.018 * rand()) * (1 - mown) + mown * (0.05 + 0.15 * rand() ** 2.4) * (0.75 + 0.3 * sin(3 * p[0] + 1.7 * p[2])), dry = rand() ** 2, k = 0.62 + 0.42 * rand(), c = scale([0.36 + 0.26 * dry, 0.5 + 0.08 * dry, 0.16 + 0.1 * dry], k)
    const count = r < 3 ? 4 : 3
    for (let j = 0; j < count; j++) {
      const t = tau * rand(), side = radial(0.0022 + 0.0011 * r, 0, t), lean = radial(h * (0.15 + 0.6 * rand()), 0, t + PI / 2 + 0.6 * vary()), root = add(p, radial(0.028 * rand() * (1 + 0.3 * r), 0, tau * rand())), n = unit([0.35 * vary(), 1, 0.35 * vary()])
      const mid = add(add(root, lean, 0.35), up, 0.6 * h), tip = add(add(root, lean), up, h), low = scale(c, 0.55), l = vertex(add(root, side, -1), n, low), m = vertex(add(root, side), n, low), b = vertex(add(mid, side, -0.7), n, scale(c, 0.86)), d = vertex(add(mid, side, 0.7), n, scale(c, 0.86)), e = vertex(tip, n, scale(c, 1.12))
      indices.push(l, m, d, d, b, l, b, d, e)
    }
    if (r > 1.1 && i % 61 === 0) { // a daisy or a late buttercup
      const top = add(p, [0.02 * vary(), h + 0.03, 0.02 * vary()]), col = i % 183 ? [0.96, 0.94, 0.88] : [0.98, 0.78, 0.16]; tube(p, top, 0.0012, 0.0009, c, 3)
      const m = vertex(add(top, up, 0.002), up, [0.93, 0.7, 0.13]), rim = Array.from({ length: 8 }, (_, j) => vertex(add(top, radial(0.0125, 0.003 * (j % 2), (tau * j) / 8)), up, col)); rim.forEach((q, j) => indices.push(m, q, rim[(j + 1) % 8]))
    }
  }
  // A working stool with splayed legs and a split ash basket.
  mat = 4
  const { x, z, bottom, top, radius, baseRadius, rim } = basket, bark = [0.42, 0.29, 0.18], willow = [0.75, 0.49, 0.237]
  for (let i = 0; i < 5; i++) board([x + 0.099 * (i - 2), bottom - 0.022, z], [0.096, 0.044, 0.478], scale([0.55, 0.337, 0.181], 0.86 + rand() * 0.18))
  for (const i of [-1, 1]) for (const j of [-1, 1]) { tube([x + i * 0.22, 0.006, z + j * 0.207], [x + i * 0.165, bottom - 0.027, z + j * 0.163], 0.021, 0.027, bark, 9); board([x + 0.17 * i, bottom - 0.078, z], [0.034, 0.082, 0.381], bark) }
  const centre = [x, 0, z]
  function coil(y, r, thick, col, wave) { let last; for (let i = 0; i <= 78; i++) { const p = add(centre, radial(r + wave * sin((13 * i * tau) / 78), y, (i * tau) / 78)); if (i) tube(last, p, thick, thick, col, 5); last = p } }
  for (let i = 0; i < 26; i++) { const a = (tau * i) / 26; tube(add(centre, radial(baseRadius + rim, bottom, a)), add(centre, radial(radius + rim, top, a)), 0.004, 0.004, scale(willow, 0.8), 5) }
  for (let j = 0; j < 16; j++) { const f = j / 16; coil(bottom + f * (top - bottom), baseRadius + rim + (radius - baseRadius) * f, 0.0046, scale(willow, 0.74 + 0.26 * rand()), 0.004 * (j % 2 ? 1 : -1)) }
  coil(top, radius + rim, rim, willow, 0)
  for (let i = 0; i < 14; i++) coil(bottom, (i + 1) * 0.009, 0.005, scale(willow, 0.62), 0)
  let last
  for (let i = 0; i <= 40; i++) { const a = (PI * i) / 40, p = add(centre, radial(radius + rim, top, a)); p[1] += sin(a) * 0.148; p[2] = z - 0.113 * sin(a); if (i) tube(last, p, 0.009, 0.009, willow, 8); last = p }
  return { vertices: new Float32Array(data), indices: new Uint32Array(indices) }
}
