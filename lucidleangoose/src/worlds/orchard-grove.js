import { bough } from '../engine/orchard.js'

// The old orchard. All dimensions are in metres. One indexed draw per
// layer, including the grass blades, branch forks and the basket's weave.
import { applePoint } from '../engine/apple.js'
import { RADIUS } from '../engine/fruit-contact.js'
const { PI, cos, sin, sqrt, hypot } = Math
const tau = 2 * PI
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k)
const scale = (a, k) => a.map((x) => x * k)
const unit = (a) => scale(a, 1 / (hypot(...a) || 1))
const cross = ([x, y, z], [i, j, k]) => [y * k - z * j, z * i - x * k, x * j - y * i]
const up = [0, 1, 0]
/** trees: [[x, z, near, big], ...] gives only these trees and their thick limbs (the stand-in for worlds/orchard-trees.js in place-orchard.js). */
export function grove(fruit, basket, trees = null) {
  let seed = 3592
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const vary = () => rand() * 2 - 1
  const radial = (r, y, a) => [r * cos(a), y, r * sin(a)]
  const bark = [0.31, 0.215, 0.142],
    twig = [0.41, 0.24, 0.105],
    willow = [0.75, 0.49, 0.237]
  const data = [],
    indices = []
  let mat = 0,
    movement = 0
  function vertex(p, n, c, m = movement) {
    const i = data.length / 12
    data.push(...p, ...n, ...c, mat, m, 0)
    return i
  }
  const quad = (a, b, c, d) => indices.push(a, b, c, c, d, a)
  function tube(a, b, r, s, col, steps = 7, follow = movement) {
    const axis = unit(add(b, a, -1)),
      u = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : up)),
      v = cross(axis, u)
    const start = data.length / 12
    for (let i = 0; i < steps; i++) {
      const ang = (tau * i) / steps,
        n = add(scale(u, cos(ang)), v, sin(ang))
      vertex(add(a, n, r), n, col)
      vertex(add(b, n, s), n, col, follow)
      const j = start + 2 * i,
        k = start + 2 * ((i + 1) % steps)
      quad(j, k, k + 1, j + 1)
    }
  }
  function board(c, size, col) {
    for (let i = 0; i < 3; i++)
      for (const sign of [-1, 1]) {
        const n = [0, 0, 0]
        n[i] = sign
        const o = add(c, n, size[i] / 2)
        const corners = []
        for (const [u, v] of [
          [1, 1],
          [1, -1],
          [-1, -1],
          [-1, 1],
        ]) {
          const p = o.slice()
          p[(i + 1) % 3] += (u * size[(i + 1) % 3]) / 2
          p[(i + 2) % 3] += (v * size[(i + 2) % 3]) / 2
          corners.push(vertex(p, n, col))
        }
        quad(...corners)
      }
  }
  function leaf(p, a, l, e, c) {
    const dir = radial(l * cos(e), l * sin(e), a),
      width = radial(l * 0.267, 0, a + PI / 2)
    const m = add(add(p, dir, 0.44), up, 0.136 * l)
    const n = unit(cross(width, dir))
    const start = vertex(p, n, scale(c, 0.58))
    const tip = vertex(add(p, dir), n, scale(c, 1.09))
    const mid = vertex(add(m, up, l * 0.06), n, c)
    for (const side of [-1, 1]) {
      const k = vertex(
        add(m, width, side),
        unit(add(n, unit(width), 0.45 * side)),
        scale(c, 0.84 + 0.07 * side),
      )
      indices.push(start, k, mid, mid, k, tip)
    }
  }
  function spray(origin, l, count) {
    mat = 2
    const a = tau * rand()
    for (let i = 0; i < count; i++) {
      const j = a + 2.4 * i
      const green = rand()
      leaf(
        add(origin, radial(0.3 * l * rand(), vary() * 0.19 * l, j)),
        j,
        l * (0.55 + rand() * 0.7),
        vary() * 0.94,
        scale([0.235 + green * 0.27, 0.37 + green * 0.2, 0.123 - green * 0.038], 0.72 + rand() * 0.42),
      )
    }
    mat = 1
  }
  function apple(p, r, steps, id) {
    mat = 3
    const base = data.length / 12,
      rows = Math.ceil(steps * 0.69)
    const c = id % 3 === 1 ? [0.91, 0.258, 0.079] : [0.82, 0.078, 0.043]
    for (let j = 0; j <= rows; j++) {
      const t = (PI * j) / rows,
        y = cos(t),
        x = sin(t)
      for (let i = 0; i < steps; i++) {
        const a = (tau * i) / steps,
          u = radial(x, y, a)
        const point = applePoint(a, y, x)
        const stripe = Math.max(0, 0.8 * cos(3 * a) + 0.24 * sin(11 * a) + 0.51 * y)
        vertex(
          add(p, point, r),
          unit([u[0] * (1 - (y / 0.86) ** 8), y - 0.095 * (1 - y * y), u[2] * (1 - (y / 0.86) ** 8)]),
          add(c, [0.133, 0.36, 0.052], stripe),
        )
        const k = base + j * steps + i,
          h = base + j * steps + ((i + 1) % steps)
        if (j) quad(k - steps, h - steps, h, k)
      }
    }
    mat = 1
    if (steps > 6) {
      const top = add(p, [r * 0.18, r * 1.19, r * 0.16])
      tube(add(p, up, 0.68 * r), top, 0.0025, 0.0017, twig, 5)
      mat = 2
      leaf(top, id * 1.7, 0.046, 0.17, [0.36, 0.49, 0.082])
    }
  }
  const limbs = []
  if (trees) {
    for (const [x, z, near, big] of trees) tree(x, z, near, big)
    return { vertices: new Float32Array(data), indices: new Uint32Array(indices), limbs }
  }
  // A sunlit grassy slope and the wheel track between the rows.
  mat = 0
  board([0, -0.05, 0], [120, 0.1, 120], [0.58, 0.59, 0.29])
  for (let i = 0; i < 9200; i++) {
    const r = 6.9 * sqrt(rand()),
      a = tau * rand(),
      p = radial(r, 0, a)
    if (Math.abs(p[0]) < 0.42 && Math.abs(p[2]) < 0.58) continue
    const h = (0.054 + rand() ** 3 * 0.22) * (0.7 + 0.32 * sin(4 * p[0] + 2 * p[2]))
    const c = scale([0.52 + rand() * 0.19, 0.625, 0.19], 0.57 + 0.47 * rand())
    const flower = i % 54 === 0
    for (let j = 0; j < 3; j++) {
      const side = radial(0.009, 0, a + 2 * j),
        n = unit([vary(), 0.57, vary()])
      const low = scale(c, 0.51)
      indices.push(
        vertex(add(p, side), n, low),
        vertex(add(p, side, -1), n, low),
        vertex(add(p, [vary() * h * 0.5, h * rand() + 0.018, vary() * h * 0.5]), n, c),
      )
    }
    if (flower) {
      const centre = add(p, up, h * 1.3)
      tube(p, centre, 0.002, 0.001, c, 3)
      for (let j = 0; j < 5; j++)
        leaf(centre, (tau * j) / 5, 0.022, 0.174, i % 3 ? [1, 0.9, 0.59] : [1, 0.589, 0.19])
    }
  }
  function tree(x, z, near, big) {
    const root = [x, 0, z],
      col = scale(bark, 0.6 + 0.49 * rand())
    mat = 1
    const bend = add(root, [0.08 * vary(), 0.67, 0.12 * vary()])
    const head = add(bend, [0.14 * vary(), 0.53, 0.12 * vary()])
    tube(root, bend, 0.153, 0.103, col, 10)
    tube(bend, head, 0.116, 0.087, col, 10)
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4 + vary() * 0.31
      const p = add(head, radial(0.54, 0.52 + rand() * 0.4, a))
      tube(head, p, 0.077, 0.041, col)
      for (let k = 0; k < 5; k++) {
        const q = add(p, radial(0.46 + rand() * 0.51, 0.11 + rand() * 0.96, a + vary()))
        tube(p, q, 0.041, 0.013, col, 5)
        if (near) limbs.push([...add(scale(p, 0.65), q, 0.35), 0.03])
        for (let h = 0; h < (near ? 8 : 4); h++) {
          const t = add(q, radial(0.25 + rand() * 0.32, 0.45 * vary(), tau * rand()))
          if (near) tube(q, t, 0.012, 0.002, col, 4)
          spray(t, big ? 0.221 : near ? 0.176 : 0.325, near ? 12 : 7)
          if (rand() < 0.19) apple(add(t, up, -0.067), near ? 0.046 : 0.063, near ? 8 : 5, h)
        }
      }
    }
  }
  for (let j = 0; j < 4; j++)
    for (let i = -3; i <= 2; i++) {
      const x = i * 3.9 + 1.4 + vary() * 0.37,
        z = -3.2 - j * 4.15 + vary() * 0.58
      tree(x, z, j === 0 && i > -2 && i <= 0, j === 0)
    }
  tree(-2.51, 0.65, true, true)
  tree(1.23, 0.07, true, false)
  // Split fruiting arm on the right. Leave room for the forearm on the left.
  tube([1.26, 0.97, 0.03], bough, 0.072, 0.04, bark, 10)
  tube(bough, [0.45, 2.04, 0.21], 0.037, 0.014, bark)
  for (let i = 0; i < 42; i++) {
    const tip = [0.83 + vary() * 0.17, 1.15 + rand() * 0.99, 0.07 + vary() * 0.35]
    tube(bough, tip, 0.009, 0.003, twig, 4)
    spray(tip, 0.109, 7)
    if (i % 6 === 2) apple(add(tip, up, -0.057), 0.04, 12, i)
  }
  for (let i = 0; i < 64; i++) {
    const p = [vary() * 1.34, 2.17 + vary() * 0.22, 0.28 + vary() * 0.54]
    tube([0.48, 2.036, 0.21], p, 0.009, 0.002, twig, 4)
    spray(p, 0.128, 9)
    if (i % 8 === 0) apple(add(p, up, -0.063), 0.043, 12, i)
  }
  // A working stool with splayed legs and a split ash basket.
  mat = 4
  const { x, z, bottom, top, radius, baseRadius, rim } = basket
  for (let i = 0; i < 5; i++)
    board(
      [x + 0.099 * (i - 2), bottom - 0.022, z],
      [0.096, 0.044, 0.478],
      scale([0.55, 0.337, 0.181], 0.86 + rand() * 0.18),
    )
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      tube(
        [x + i * 0.22, 0.006, z + j * 0.207],
        [x + i * 0.165, bottom - 0.027, z + j * 0.163],
        0.027,
        0.036,
        bark,
        9,
      )
      board([x + 0.17 * i, bottom - 0.078, z], [0.034, 0.082, 0.381], bark)
    }
  const centre = [x, 0, z]
  function coil(y, r, thick, col, wave) {
    let last
    for (let i = 0; i <= 104; i++) {
      const p = add(centre, radial(r + wave * sin((13 * i * tau) / 104), y, (i * tau) / 104))
      if (i) tube(last, p, thick, thick, col, 6)
      last = p
    }
  }
  for (let i = 0; i < 26; i++) {
    const a = (tau * i) / 26
    tube(
      add(centre, radial(baseRadius + rim, bottom, a)),
      add(centre, radial(radius + rim, top, a)),
      0.004,
      0.004,
      scale(willow, 0.8),
      5,
    )
  }
  for (let j = 0; j < 16; j++) {
    const f = j / 16
    coil(
      bottom + f * (top - bottom),
      baseRadius + rim + (radius - baseRadius) * f,
      0.0046,
      scale(willow, 0.74 + 0.26 * rand()),
      0.004 * (j % 2 ? 1 : -1),
    )
  }
  coil(top, radius + rim, rim, willow, 0)
  coil(top - 0.012, radius + rim, 0.005, scale(willow, 0.74), 0)
  for (let i = 0; i < 14; i++) coil(bottom, (i + 1) * 0.009, 0.005, scale(willow, 0.62), 0)
  // Arched carry loop behind the opening, outside the release cylinder.
  let last
  for (let i = 0; i <= 40; i++) {
    const a = (PI * i) / 40
    const p = add(centre, radial(radius + rim, top, a))
    p[1] += sin(a) * 0.148
    p[2] = z - 0.113 * sin(a)
    if (i) tube(last, p, 0.009, 0.009, willow, 8)
    last = p
  }
  const fixed = indices.length
  for (const f of fruit) {
    const base = f.base
    const tip = add(base, [0.035, 0.119, -0.022])
    mat = 1
    movement = 0
    tube(bough, tip, 0.013, 0.004, twig, 6)
    tube(tip, add(base, up, 0.04), 0.003, 0.0019, twig, 5, 7 + f.id)
    spray(tip, 0.069, 4)
    movement = 1 + f.id
    apple([0, 0, 0], RADIUS, 24, f.id)
  }
  return { vertices: new Float32Array(data), indices: new Uint32Array(indices), fixed }
}
