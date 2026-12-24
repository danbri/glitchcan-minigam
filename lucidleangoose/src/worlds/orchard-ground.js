// The ground of the orchard: grass with a mown way, clover, daisies, dry stalks, windfall apples and a basket. Metres, y up. Twelve numbers for each corner: place 3, normal 3, colour 3 (as on a screen), material, 0, 0.
// Materials: 0 ground, 1 bark, 2 leaf, 3 apple, 4 wood and willow, 5 grass. The trees come from another file with the same corners (place-orchard.js).
const { PI, cos, sin, sqrt, hypot } = Math, tau = 2 * PI, up = [0, 1, 0]
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), scale = (a, k) => a.map((x) => x * k), unit = (a) => scale(a, 1 / (hypot(...a) || 1))
const cross = ([x, y, z], [i, j, k]) => [y * k - z * j, z * i - x * k, x * j - y * i], radial = (r, y, a) => [r * cos(a), y, r * sin(a)]

/** The mown way between the rows: through her place, along this direction. across(): distance from its middle, m. */
export const WAY = [-0.86, -0.51], across = (x, z) => -x * WAY[1] + z * WAY[0]
/** She stands at 0, 0. basket: { x, z, bottom, top, baseRadius, radius, rim }. trees: [[x, z], ...], for the windfalls. */
export function ground(basket, trees, tufts = 15500) {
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
  board([0, -0.05, 0], [160, 0.1, 160], [0.47, 0.54, 0.22])
  // Smooth noise, for clumps.
  const at = (i, j) => { const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return n - Math.floor(n) }, soft = (t) => t * t * (3 - 2 * t)
  const lumps = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = soft(x - i), v = soft(z - j); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v }
  // A blade in two parts, bent over at the tip. Its light is that of the ground, so its normal is nearly up.
  function blade(p, h, wide, turn, bow, c, dark = 0.5) {
    const side = radial(wide, 0, turn), lean = radial(h * bow, 0, turn + PI / 2), n = unit([0.4 * vary(), 1, 0.4 * vary()]), mid = add(add(p, lean, 0.3), up, 0.62 * h), tip = add(add(p, lean), up, h * (1 - 0.35 * bow))
    const l = vertex(add(p, side, -1), n, scale(c, dark)), m = vertex(add(p, side), n, scale(c, dark)), b = vertex(add(mid, side, -0.75), n, scale(c, 0.9)), d = vertex(add(mid, side, 0.75), n, scale(c, 0.9)), e = vertex(tip, n, scale(c, 1.14)); indices.push(l, m, d, d, b, l, b, d, e)
  }
  const flower = (p, h, r, petal, heart) => { const top = add(p, [0.03 * vary(), h, 0.03 * vary()]); tube(p, top, 0.0012, 0.0009, [0.34, 0.45, 0.16], 3); const m = vertex(add(top, up, 0.003), up, heart), rim = Array.from({ length: 10 }, (_, j) => vertex(add(top, radial(j % 2 ? r : 0.78 * r, 0.002 * (j % 2), (tau * j) / 10)), up, petal)); rim.forEach((q, j) => indices.push(m, q, rim[(j + 1) % 10])) }
  mat = 5
  for (let i = 0; i < tufts; i++) {
    const r = 0.05 + 10 * rand() ** 0.85, a = tau * rand(), p = radial(r, 0, a), way = Math.abs(across(p[0], p[2]) + 0.12 * Math.sin(1.3 * p[0])), mown = soft(Math.min(1, Math.max(0, (way - 0.62) / 0.55))), clump = lumps(p[0] * 2.1 + 40, p[2] * 2.1 + 40), wild = lumps(p[0] * 0.7 + 9, p[2] * 0.7 + 90)
    if (r > 4 && rand() > 0.35 + clump) continue
    // Where she stands and steps no blade is higher than 28 mm, or it comes through her shoe.
    // The way is short, with some longer blades that the mower missed; beside it the grass stands in clumps of unequal height.
    const tall = (1 - mown) * (0.016 + 0.022 * rand() + (rand() < 0.05 ? 0.035 : 0)) + mown * (0.03 + 0.17 * clump * clump * (0.4 + 0.9 * wild)), dry = Math.max(0, wild - 0.45) * 1.2 * rand()
    const hue = rand(), c = [0.27 + 0.17 * hue + 0.36 * dry, 0.45 + 0.09 * hue + 0.06 * dry, 0.10 + 0.07 * hue + 0.16 * dry], many = r < 2.2 ? 5 : 4
    for (let j = 0; j < many; j++) { const spread = 0.012 + 0.03 * rand() * (1 + 0.25 * r), q = add(p, radial(spread, 0, tau * rand())), h = Math.min(tall * (0.35 + 0.95 * rand() ** 1.4), r < 1.3 ? 0.028 : 1); blade(q, h, 0.0014 + 0.0011 * rand() + 0.0007 * r, tau * rand(), 0.12 + 0.75 * rand() * rand(), scale(c, 0.72 + 0.5 * rand())) }
    if (mown > 0.7 && rand() < 0.055) { const h = 0.16 + 0.22 * rand(), t = tau * rand(), straw = [0.74, 0.62, 0.36]; blade(p, h, 0.0016 + 0.0002 * r, t, 0.12 + 0.25 * rand(), straw, 0.8); for (let j = 0; j < 4; j++) blade(add(add(p, up, h * 0.78), radial(0.004, 0, j)), h * 0.25, 0.0035, t + 1.7 * j, 0.5, scale(straw, 0.92), 1) } // a dry stalk with seeds
    if (r > 0.45 && rand() < 0.024 * (1.4 - mown) && wild > 0.4) flower(p, 0.025 + 0.03 * rand() + 0.06 * mown, 0.0105, [0.96, 0.95, 0.90], [0.95, 0.73, 0.12]) // daisies
    if (clump > 0.72 && mown < 0.8 && rand() < 0.35) for (let j = 0; j < 3; j++) { const q = add(p, radial(0.05 * rand(), 0.012 + 0.012 * rand(), tau * rand())), t = tau * rand(); for (let k = 0; k < 3; k++) { const d = t + (tau * k) / 3, n = unit([0.2 * vary(), 1, 0.2 * vary()]), g = [0.25, 0.46, 0.16], o = vertex(q, n, scale(g, 1.35)); indices.push(o, vertex(add(q, radial(0.011, 0.001, d - 0.5)), n, g), vertex(add(q, radial(0.013, 0.002, d + 0.5)), n, g)) } } // clover
  }
  // Windfalls under the trees: red, yellow, and brown where they lie longer.
  mat = 3
  for (const [tx, tz] of trees) for (let i = 0; i < 16; i++) {
    const q = [tx, 0, tz], p = add(q, radial(0.35 + 1.5 * sqrt(rand()), 0, tau * rand())), old = rand(), r = 0.028 + 0.009 * rand(), c = old > 0.75 ? [0.42, 0.24, 0.12] : old > 0.45 ? [0.78, 0.60, 0.16] : [0.74, 0.13, 0.07]; if (hypot(...p) > 14 || (Math.abs(across(p[0], p[2])) < 0.5 && hypot(...p) < 3)) continue
    const rows = 7, n = 11, start = data.length / 12; for (let j = 0; j <= rows; j++) for (let k = 0; k < n; k++) { const t = (PI * j) / rows, a = (tau * k) / n, u = radial(sin(t), cos(t), a); vertex(add([p[0], 0.86 * r, p[2]], [u[0] * r, u[1] * r * 0.9, u[2] * r]), u, scale(c, 0.85 + 0.25 * cos(3 * a + i))); if (j) { const f = start + j * n + k, g = start + j * n + ((k + 1) % n); quad(f - n, g - n, g, f) } }
  }
  // A split ash basket on the grass.
  mat = 4
  const { x, z, bottom, top, radius, baseRadius, rim } = basket, willow = [0.75, 0.49, 0.237]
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
