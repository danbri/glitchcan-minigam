// Orchid Walk. All positions are in metres in the market_1 tangent frame.
// The folded cloth and pendants follow the original counters and stall plans.
import { BoxGeometry, SphereGeometry, CylinderGeometry, Euler, Vector3, Matrix4, Quaternion } from 'three'
import { marketPieces } from '../../../src/worlds/titan-market.js'

export function orchid() {
  const vertices = [],
    indices = [],
    solids = []
  const cube = new BoxGeometry(),
    ball = new SphereGeometry(0.5, 14, 10),
    drum = new CylinderGeometry(0.5, 0.5, 1, 16)
  const wire = new CylinderGeometry(0.5, 0.5, 1, 6)
  const up = new Vector3(0, 1, 0),
    v = new Vector3(),
    n = new Vector3()
  const gold = [0.78, 0.42, 0.15],
    oak = [0.34, 0.173, 0.128],
    ink = [0.062, 0.079, 0.128],
    metal = [0.145, 0.218, 0.283],
    mint = [0.14, 1.2, 1.57],
    flame = [2.5, 1.25, 0.36],
    pink = [1.86, 0.19, 0.37]
  const rot = (y = 0, x = 0) => new Quaternion().setFromEuler(new Euler(x, y, 0, 'YXZ'))
  function piece(geo, x, y, z, sx, sy, sz, colour, k = 0, r = rot()) {
    const p = geo.attributes.position,
      a = geo.attributes.normal,
      base = vertices.length / 10
    for (let i = 0; i < p.count; i++) {
      v.set(p.getX(i) * sx, p.getY(i) * sy, p.getZ(i) * sz).applyQuaternion(r)
      n.set(a.getX(i) / sx, a.getY(i) / sy, a.getZ(i) / sz)
        .normalize()
        .applyQuaternion(r)
      vertices.push(x + v.x, y + v.y, z + v.z, n.x, n.y, n.z, ...colour, k)
    }
    for (const id of geo.index.array) indices.push(base + id)
  }
  function box(...a) {
    piece(cube, ...a)
  }
  function orb(...a) {
    piece(ball, ...a)
  }
  function tube(a, b, w, c, k = 0, geo = wire) {
    const mid = new Vector3(...a).lerp(new Vector3(...b), 0.5)
    const dir = new Vector3(...b).sub(new Vector3(...a))
    piece(
      geo,
      ...mid.toArray(),
      w,
      dir.length(),
      w,
      c,
      k,
      new Quaternion().setFromUnitVectors(up, dir.normalize()),
    )
  }
  function solid(x, y, z, sx, sy, sz) {
    solids.push(x, y, z, 0, sx * 0.5, sy * 0.5, sz * 0.5, 0)
  }
  let seed = 8129
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
  // Relief between the pier ribs, dark machinery at the crown.
  function tower(x, z, w, h, d, heart = false) {
    const tone = [0.038 + 0.043 * rnd(), 0.064 + 0.051 * rnd(), 0.127 + 0.066 * rnd()]
    box(x, h * 0.5, z, w, h, d, tone, heart ? 4 : 3)
    solid(x, h * 0.5, z, w, h, d)
    for (let i = 0; i <= 4; i++) box(x + w * (i / 4 - 0.5), h * 0.5, z + d * 0.5, 0.19, h + 0.4, 0.4, metal)
    const r = 2 + Math.floor(rnd() * 5)
    for (let i = 0; i < r; i++) {
      const y = h * (0.21 + (0.7 * i) / r)
      box(x, y, z, w + 0.42, 0.44, d + 0.45, ink)
      if (i === r - 1 || i === 1) box(x, y + 0.13, z, w + 0.44, 0.055, d + 0.48, i === 1 ? mint : pink, 2)
    }
    for (let i = 0; i < 3; i++)
      box(
        x,
        h + 0.75 + i * 1.35,
        z,
        w * (0.94 - 0.19 * i),
        1.51,
        d * (0.94 - 0.17 * i),
        tone,
        i === 1 ? 3 : 0,
      )
    tube([x, h, z], [x, h + 7, z], 0.105, metal)
    orb(x, h + 7, z, 0.28, 0.32, 0.28, pink, 2)
  }
  tower(9, -33, 10.8, 26, 8, true)
  tower(-4, -43, 11, 19, 9)
  tower(-14, -33, 6, 23, 9)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      tower(side * (16 + 5 * rnd()), 22 - i * 9, 7 + rnd() * 4, 10 + rnd() * 28, 8)
    for (let i = 0; i < 9; i++)
      tower(side * (27 + 16 * rnd()), 24 - i * 10, 9 + rnd() * 5, 20 + rnd() * 50, 9)
    for (let i = 0; i < 5; i++) tower(side * (6 + i * 10), -58 - 12 * rnd(), 9, 30 + rnd() * 28, 10)
    tower(6 * side, 34, 11, 21 + rnd() * 17, 10)
  }
  // Strands on porcelain bobbins. Longer lengths sag lower.
  function string(a, b, sag, count, style) {
    let prev
    for (let j = 0; j <= count; j++) {
      const t = j / count
      const p = a.map((v, i) => v * (1 - t) + b[i] * t)
      p[1] -= 4 * sag * t * (1 - t)
      if (prev) tube(prev, p, 0.022, ink)
      prev = p
      const [x, y, z] = p
      const big = style && j % 3 === 1
      const h = big ? 0.29 : 0.092
      piece(wire, x, y - h * 0.5, z, 0.036, h, 0.036, metal)
      if (big) {
        piece(drum, x, y - h - 0.21, z, 0.32, 0.46, 0.32, j % 2 ? pink : flame, 6)
        for (const s of [-0.24, 0.24]) piece(drum, x, y - h - 0.21 + s, z, 0.34, 0.055, 0.34, oak)
        tube([x, y - h - 0.42, z], [x, y - h - 0.69, z], 0.033, pink)
      } else orb(x, y - h - 0.06, z, 0.112, 0.16, 0.112, j % 8 === 0 ? mint : flame, 2)
    }
  }
  for (const sign of [-1, 1]) {
    for (const z of [-12, -3, 5]) {
      const x = 6.7 * sign
      tube([x, 0, z], [x, 5.8, z], 0.112, metal)
      solid(x, 2.9, z, 0.13, 5.8, 0.13)
      piece(drum, x, 5.68, z, 0.24, 0.31, 0.24, gold)
    }
    string([6.7 * sign, 5.5, 5], [6.7 * sign, 5, -3], 0.69, 13, true)
    string([6.7 * sign, 5, -3], [6.7 * sign, 5.4, -12], 0.75, 14, true)
    string([3.8 * sign, 5.28, 6], [7.1 * sign, 3.82, -2], 0.52, 14, false)
  }
  string([-11, 7.2, -12], [11, 7.5, -12], 1.65, 30, true)
  string([-12, 9.8, -17], [12, 8.1, -17], 2, 44, false)
  string([-8, 7.7, 1.1], [8, 6.8, 1.1], 1.26, 27, false)
  // The station tube crosses the canyon at an oblique angle.
  const rail = (x) => [x, 7.6 + 0.073 * x, -18 + 0.52 * x]
  for (let i = 0; i <= 25; i++) {
    const x = -27 + i * 2.2,
      [u, y, z] = rail(x)
    const ring = (a) => [u - 0.52 * Math.cos(a) * 1.13, y + 1.27 * Math.sin(a), z + Math.cos(a) * 1.13]
    for (let j = 0; j < 20; j++)
      tube(ring((j * Math.PI) / 10), ring(((j + 1) * Math.PI) / 10), 0.088, metal)
    if (i % 5 === 0) tube([x, 0, z], [x, y - 1, z], 0.45, metal)
  }
  for (const dy of [-1.24, 1.24, -1.07]) {
    const edge = (x) => rail(x).map((v, i) => (i === 1 ? v + dy : v))
    tube(
      edge(-27),
      edge(28),
      dy === -1.24 ? 0.32 : 0.067,
      dy === -1.07 ? mint : metal,
      dy === -1.07 ? 2 : 0,
    )
  }
  const coach = rail(0)
  orb(...coach, 5.3, 1.48, 1.46, [0.36, 0.48, 0.61], 7, rot(-0.48))
  orb(coach[0], coach[1] + 0.14, coach[2], 4.84, 0.8, 1.56, [1.55, 0.7, 0.17], 8, rot(-0.48))
  const stalls = []
  for (const side of [-1, 1])
    for (let j = 0; j < 6; j++) {
      stalls.push({
        x: side * 6.9,
        z: 4.18 - j * 3.06,
        ry: (-side * Math.PI) / 2,
        s: rnd(),
        colour: [2, 0, 1, 3, 2, 4][j],
        kind: ['bowls', 'lamps', 'crates', 'jars', 'bowls', 'lamps'][j],
      })
    }
  for (let j = 0; j < 5; j++)
    stalls.push({ x: (j - 2) * 3, z: -14.4, ry: 0, s: rnd(), colour: j, kind: 'lamps' })
  const goods = marketPieces({ stalls })
  for (const [name, geo, material] of [
    ['boxes', cube, 0],
    ['strips', cube, 2],
    ['cylinders', drum, 5],
    ['lamps', ball, 2],
    ['lanterns', drum, 6],
  ]) {
    for (const p of goods[name]) {
      const lamp = name === 'lamps',
        colour = lamp ? flame : p.tint
      piece(
        geo,
        p.x,
        p.y + (name === 'cylinders' ? p.sy / 2 : 0),
        p.z,
        p.sx,
        p.sy,
        p.sz,
        colour,
        material,
        rot(p.ry),
      )
      if (name === 'boxes' && p.sy === 1) solid(p.x, p.y, p.z, p.ry ? p.sz : p.sx, p.sy, p.ry ? p.sx : p.sz)
    }
  }
  for (const p of goods.awnings) {
    const q = rot(p.ry, p.rx)
    piece(cube, p.x, p.y, p.z, p.sx, 0.042, p.sz, p.tint, 1, q)
    const hem = new Vector3(0, -0.066, p.sz / 2).applyQuaternion(q)
    orb(p.x + hem.x, p.y + hem.y, p.z + hem.z, p.sx * 1.05, 0.29, 0.05, p.tint, 1, rot(p.ry))
  }
  for (const st of stalls) {
    const r = rot(st.ry)
    const pt = (x, y, z) =>
      new Vector3(x, y, z)
        .applyQuaternion(r)
        .add(new Vector3(st.x, 0, st.z))
        .toArray()
    box(...pt(0, 1.86, 0.8), 1.11, 0.26, 0.042, oak, 0, r)
    for (let i = 0; i < 7; i++)
      box(...pt(i * 0.13 - 0.39, 1.86, 0.832), 0.07, 0.064 + 0.09 * rnd(), 0.018, gold, 2, r)
    for (let i = 0; i < 12; i++)
      box(
        ...pt((i - 5.5) * 0.199, 0.47, 0.556),
        0.174,
        0.8,
        0.025,
        [0.41, 0.124 + 0.06 * rnd(), 0.051],
        0,
        r,
      )
    if (st.kind === 'crates')
      for (let j = 0; j < 30; j++)
        orb(
          ...pt((rnd() - 0.5) * 2, 1.32 + rnd() * 0.11, rnd() * 0.6 - 0.3),
          0.18,
          0.16,
          0.18,
          j % 2 ? [0.88, 0.36, 0.02] : [0.64, 0.07, 0.02],
        )
  }
  const contacts = []
  // Copper kettles and luminous paper under the closer pair of awnings.
  for (const [x, z] of [
    [-4.14, 0.55],
    [4.1, -0.62],
    [-4.9, -4.2],
    [4.85, 3.5],
  ]) {
    piece(drum, x, 0.56, z, 0.24, 1.12, 0.24, metal)
    piece(drum, x, 0.085, z, 0.73, 0.17, 0.73, ink)
    piece(drum, x, 1.11, z, 0.79, 0.14, 0.79, oak)
    piece(drum, x, 1.33, z, 0.26, 0.28, 0.26, flame, 6)
    orb(x, 1.5, z, 0.28, 0.09, 0.28, gold)
    solid(x, 0.58, z, 0.62, 1.16, 0.62)
    contacts.push(x, z, 0.56, 0.56)
  }
  // The lamp moth. Wing bases stay on the thorax as they fold.
  for (const k of [-1, 1]) {
    orb(
      k * 0.069,
      0.035,
      0,
      0.163,
      0.105,
      0.012,
      [3.9, 1.69, 0.27],
      9,
      new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), k * 0.61),
    )
    orb(k * 0.049, -0.025, 0, 0.108, 0.065, 0.009, [2.4, 0.46, 0.13], 9)
    orb(k * 0.096, 0.059, 0.008, 0.037, 0.036, 0.01, [0.62, 0.073, 0.04], 9)
    tube([0, 0.044, 0], [k * 0.03, 0.095, 0.02], 0.004, flame, 9)
  }
  orb(0, 0, 0.006, 0.026, 0.13, 0.026, [3.7, 2.54, 0.39], 9)
  return {
    contacts,
    vertices: new Float32Array(vertices),
    indices: new Uint32Array(indices),
    solids: new Float32Array(solids),
  }
}
