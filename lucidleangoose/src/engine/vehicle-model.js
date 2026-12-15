// Vehicle models built in code: a generic mid-detail sedan cab in taxi yellow
// (no wordmark, no medallion number, no badge: the colour and a plain roof
// light only) and, from the same parameters, a sealed robotaxi for Titan.
// One spec, three levels of detail, each a set of parts (paint, trim, glass,
// lights, wheel, beam) that vehicles.js draws as one instanced mesh a part.
// Metres; +z forward, +y up, the ground at y = 0, the car's centre at x = z = 0.
// Design, triangle counts and costs: docs/vehicles-20261215.md.
import { BufferGeometry, Color, Float32BufferAttribute, Uint32BufferAttribute } from 'three'

const lin = (hex) => {
  const c = new Color(hex)
  return [c.r, c.g, c.b]
}

/** A generic sedan cab (proportions of a long-wheelbase North American sedan). */
export const CAB = Object.freeze({
  id: 'cab',
  length: 5.1,
  width: 1.88,
  wheelbase: 2.98,
  track: 1.6,
  wheelR: 0.345,
  tyreW: 0.235,
  bottom: 0.2,
  belt: 1.0,
  hood: 0.95,
  deck: 0.98,
  nose: 0.74,
  tail: 0.84,
  roof: 1.47,
  roofFront: 0.12,
  roofRear: -1.05,
  screen: 0.95, // windscreen base (z)
  rearScreen: -1.62, // rear window base (z)
  tumble: 0.8, // roof width over belt width
  hover: 0,
  cabin: 'sedan', // pillars, roof panel, driver's seat at the front left
  wheels: 'wheels',
  roofKit: 'sign', // a plain roof light
  fins: false,
  stripes: false,
  colours: {
    paint: lin('#f4b30c'),
    trim: lin('#141518'),
    chrome: lin('#c8ccd2'),
    glass: lin('#22303a'),
    seat: lin('#1c1a19'),
    plate: lin('#dcdcd4'),
    head: lin('#fff4dc'),
    tailLight: lin('#d0140c'),
    amber: lin('#ff8a10'),
    sign: lin('#fff0c4'),
    beam: lin('#ffe9c0'),
    tyre: lin('#151515'),
    rim: lin('#8e939a'),
  },
})

/**
 * The robotaxi of Titan, derived from the cab: the same body underneath, a
 * sealed teardrop canopy (cold at -179 °C, air four times as dense; nobody
 * rides outside), no driver's position, lounge seats facing each other, a
 * sensor mast and corner pods, lit panels, chrome speed stripes, a small tail
 * fin, closed wheel spats and a hover skirt (lift is cheap in dense air at a
 * seventh of Earth's gravity). drift-city/skills/drift-city/SKILL.md, the brief.
 */
export const ROBOTAXI = Object.freeze({
  ...CAB,
  id: 'robotaxi',
  roof: 1.62,
  roofFront: 0.55,
  roofRear: -0.55,
  screen: 1.55,
  rearScreen: -2.05,
  tail: 0.9,
  deck: 0.96,
  nose: 0.7,
  tumble: 0.7,
  hover: 0.16,
  cabin: 'canopy',
  wheels: 'skirt',
  roofKit: 'sensors',
  fins: true,
  stripes: true,
  colours: {
    ...CAB.colours,
    paint: lin('#e9e2d2'), // porcelain lacquer
    trim: lin('#262a30'),
    glass: lin('#5a7684'),
    seat: lin('#6a2e3a'),
    head: lin('#e0fbff'),
    tailLight: lin('#ff3a6a'),
    amber: lin('#6ff2ff'),
    sign: lin('#7ff6ff'),
    beam: lin('#7fe8ff'),
  },
})

// ---------------------------------------------------------------- builder

/** Pieces of one level of detail: per part, positions, normals, colours and indices. */
class Parts {
  constructor() {
    this.parts = {}
  }
  part(name) {
    return (this.parts[name] ??= { p: [], n: [], c: [], i: [] })
  }
  /** One piece: an indexed patch with its own normals (smooth inside the piece, a crease at its edges). */
  add(name, positions, indices, colour, flat = false) {
    if (flat) {
      const p = [],
        i = []
      for (const k of indices) {
        p.push(positions[k])
        i.push(i.length)
      }
      positions = p
      indices = i
    }
    const t = this.part(name),
      base = t.p.length / 3
    const n = new Float64Array(positions.length * 3)
    for (let k = 0; k < indices.length; k += 3) {
      const a = positions[indices[k]],
        b = positions[indices[k + 1]],
        c = positions[indices[k + 2]]
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx
      for (const j of [indices[k], indices[k + 1], indices[k + 2]]) {
        n[j * 3] += nx
        n[j * 3 + 1] += ny
        n[j * 3 + 2] += nz
      }
    }
    positions.forEach((q, j) => {
      t.p.push(q[0], q[1], q[2])
      const l = Math.hypot(n[j * 3], n[j * 3 + 1], n[j * 3 + 2]) || 1
      t.n.push(n[j * 3] / l, n[j * 3 + 1] / l, n[j * 3 + 2] / l)
      const col = typeof colour === 'function' ? colour(q, j) : colour
      t.c.push(col[0], col[1], col[2])
    })
    for (const k of indices) t.i.push(base + k)
  }
  /** A grid of rows (each an array of points, all of one length), joined row to row; ring: join the last column to the first. */
  grid(name, rows, colour, { ring = false, flat = false } = {}) {
    const m = rows[0].length,
      pos = rows.flat(),
      idx = []
    const cols = ring ? m : m - 1
    for (let r = 0; r + 1 < rows.length; r++)
      for (let k = 0; k < cols; k++) {
        const a = r * m + k,
          b = r * m + ((k + 1) % m),
          c = (r + 1) * m + ((k + 1) % m),
          d = (r + 1) * m + k
        idx.push(a, b, c, a, c, d)
      }
    this.add(name, pos, idx, colour, flat)
  }
  /** A fan from a centre point over a closed ring (an end cap). */
  cap(name, ring, centre, colour, reverse = false) {
    const pos = [centre, ...ring],
      idx = []
    for (let k = 0; k < ring.length; k++) {
      const a = 1 + k,
        b = 1 + ((k + 1) % ring.length)
      reverse ? idx.push(0, b, a) : idx.push(0, a, b)
    }
    this.add(name, pos, idx, colour, true)
  }
  /** A box, centre and full size, optionally turned about x by `tilt` radians (flat shaded). */
  box(name, [cx, cy, cz], [sx, sy, sz], colour, tilt = 0) {
    const c = Math.cos(tilt), s = Math.sin(tilt)
    const P = []
    for (const z of [-0.5, 0.5])
      for (const y of [-0.5, 0.5])
        for (const x of [-0.5, 0.5]) {
          const ly = y * sy, lz = z * sz
          P.push([cx + x * sx, cy + ly * c - lz * s, cz + ly * s + lz * c])
        }
    const I = [0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4, 2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5]
    this.add(name, P, I, colour, true)
  }
  /** A rounded slab (superellipse section along z), e.g. a bumper, lens or seat. */
  pill(name, [cx, cy, cz], [sx, sy, sz], colour, { seg = 10, n = 4, rows = 4 } = {}) {
    const R = []
    for (let r = 0; r <= rows; r++) {
      const t = r / rows,
        zz = cz + (t - 0.5) * sz
      // ends rounded: the section shrinks a little at the first and last row
      const k = r === 0 || r === rows ? 0.82 : 1
      R.push(superRing(seg, (sx / 2) * k, (sy / 2) * k, n).map(([x, y]) => [cx + x, cy + y, zz]))
    }
    this.grid(name, R, colour, { ring: true })
    this.cap(name, R[0], [cx, cy, R[0][0][2]], colour, true)
    this.cap(name, R[rows], [cx, cy, R[rows][0][2]], colour)
  }
  /** A surface of revolution about the x axis: profile [[r, x, colour]...], seg sides. */
  lathe(name, profile, seg, offset = [0, 0, 0]) {
    const rows = profile.map(([r, x]) => {
      const row = []
      for (let k = 0; k < seg; k++) {
        const a = (k / seg) * Math.PI * 2
        row.push([offset[0] + x, offset[1] + r * Math.cos(a), offset[2] + r * Math.sin(a)])
      }
      return row
    })
    // each band takes the colour of its first profile point; a band is its own piece (creases between bands)
    for (let b = 0; b + 1 < rows.length; b++) this.grid(name, [rows[b], rows[b + 1]], profile[b][2], { ring: true })
  }
  geometries() {
    const out = {}
    for (const [name, t] of Object.entries(this.parts)) {
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(t.p, 3))
      g.setAttribute('normal', new Float32BufferAttribute(t.n, 3))
      g.setAttribute('color', new Float32BufferAttribute(t.c, 3))
      g.setIndex(new Uint32BufferAttribute(t.i, 1))
      g.computeBoundingSphere()
      g.name = name
      out[name] = g
    }
    return out
  }
}

/** Points of a superellipse |x/a|^n + |y/b|^n = 1, seg of them, starting at the bottom (0, -b). */
export function superRing(seg, a, b, n) {
  const out = []
  for (let k = 0; k < seg; k++) {
    const t = -Math.PI / 2 + (k / seg) * Math.PI * 2
    const c = Math.cos(t), s = Math.sin(t)
    out.push([a * Math.sign(c) * Math.abs(c) ** (2 / n), b * Math.sign(s) * Math.abs(s) ** (2 / n)])
  }
  return out
}

const smooth = (t) => t * t * (3 - 2 * t)
/** Piecewise smooth interpolation through keys [[z, value]...] (sorted by z). */
export function profile(keys, z) {
  if (z <= keys[0][0]) return keys[0][1]
  for (let k = 1; k < keys.length; k++)
    if (z <= keys[k][0]) {
      const [z0, a] = keys[k - 1],
        [z1, b] = keys[k]
      return a + (b - a) * smooth((z - z0) / (z1 - z0))
    }
  return keys[keys.length - 1][1]
}

// ---------------------------------------------------------------- the body

/** The body's shape functions of a spec: plan taper, top and bottom lines, arch heights. */
export function bodyShape(spec) {
  const L = spec.length / 2,
    W = spec.width / 2
  const top = [
    [-L, spec.tail],
    [-L + 0.22, spec.deck],
    [spec.rearScreen, spec.deck + 0.02],
    [spec.screen, spec.belt],
    [L - 0.42, spec.hood],
    [L, spec.nose],
  ]
  const bottom = [
    [-L, spec.bottom + 0.24],
    [-L + 0.5, spec.bottom],
    [L - 0.55, spec.bottom],
    [L, spec.bottom + 0.22],
  ]
  const plan = (z) => {
    const zn = Math.min(1, Math.abs(z) / L)
    return (1 - zn ** 14) ** (1 / 14)
  }
  const archR = spec.wheelR + 0.075
  const axles = [spec.wheelbase / 2, -spec.wheelbase / 2]
  /** The arch's top edge over z (the height the body's sides keep above), or -Infinity. */
  const arch = (z) => {
    let y = -Infinity
    for (const a of axles) {
      const d = z - a
      if (Math.abs(d) < archR) y = Math.max(y, spec.wheelR + Math.sqrt(archR * archR - d * d) - 0.02)
    }
    return y
  }
  return { L, W, top: (z) => profile(top, z), bottom: (z) => profile(bottom, z), plan, arch, axles, archR }
}

/** Body sections along z (the ends closer), each a closed ring of `seg` points. */
function bodyRings(spec, shape, seg, step, archRows = 8) {
  const { L, W } = shape
  const zs = new Set()
  for (let z = -L * 0.995; z <= L * 0.995 + 1e-9; z += step) zs.add(Math.round(z * 1000) / 1000)
  // denser over the wheel arches, for a round opening
  for (const a of shape.axles)
    for (let k = -archRows; k <= archRows; k++) zs.add(Math.round((a + (k / archRows) * (shape.archR + 0.02)) * 1000) / 1000)
  for (const z of [-L * 0.995, L * 0.995, -L * 0.985, L * 0.985, -L * 0.97, L * 0.97]) zs.add(Math.round(z * 1000) / 1000)
  const list = [...zs].sort((a, b) => a - b)
  return list.map((z) => {
    const f = shape.plan(z)
    const yt = shape.top(z),
      yb = shape.bottom(z)
    const yc = (yt + yb) / 2,
      hh = ((yt - yb) / 2) * (0.82 + 0.18 * f)
    const a = W * f
    const archY = shape.arch(z)
    // the wheel well: the outer part of the underside (outside the inner tyre face) keeps above the arch
    const well = spec.track / 2 - spec.tyreW / 2 - 0.06
    return superRing(seg, a, hh, 7).map(([x, y]) => {
      // tumblehome: the shoulders lean in
      const up = Math.max(0, y / hh)
      x *= 1 - 0.07 * up * up
      let yy = yc + y
      if (Math.abs(x) > well && yy < archY) yy = archY
      return [x, yy, z]
    })
  })
}

// ---------------------------------------------------------------- the cabin (greenhouse)

/** The greenhouse surface: z, and s in [0, 1] across (0 the left belt, 1 the right belt), offset metres outward. */
function cabinSurface(spec, shape) {
  const front = spec.screen,
    rear = spec.rearScreen
  const height = (z) => {
    const belt = shape.top(z) + 0.004
    let t = 1
    if (z > spec.roofFront) t = 1 - (z - spec.roofFront) / (front - spec.roofFront)
    else if (z < spec.roofRear) t = 1 - (spec.roofRear - z) / (spec.roofRear - rear)
    t = Math.max(0, Math.min(1, t))
    // a curved windscreen and rear window (convex), the canopy rounder still
    const e = spec.cabin === 'canopy' ? 0.45 : 0.62
    return { belt, h: (spec.roof - belt) * (1 - (1 - t) ** (1 / e)) ** e }
  }
  const P = (z, s) => {
    const { belt, h } = height(z)
    const w0 = shape.W * shape.plan(z) * 0.93 - 0.05
    const w1 = w0 * spec.tumble
    const th = Math.PI * (1 - s)
    const c = Math.cos(th),
      sn = Math.sin(th)
    const n = spec.cabin === 'canopy' ? 2.6 : 3.6
    const v = Math.abs(sn) ** (2 / n)
    const u = Math.sign(c) * Math.abs(c) ** (2 / n)
    return [u * (w0 + (w1 - w0) * v), belt + h * v, z]
  }
  /** P pushed `d` metres along the surface normal (numeric). */
  const off = (z, s, d) => {
    const p = P(z, s)
    if (!d) return p
    const e = 1e-3
    const a = P(z + e, s),
      b = P(z, Math.min(1, s + e)),
      a2 = P(z - e, s),
      b2 = P(z, Math.max(0, s - e))
    const tz = [a[0] - a2[0], a[1] - a2[1], a[2] - a2[2]],
      ts = [b[0] - b2[0], b[1] - b2[1], b[2] - b2[2]]
    let n = [tz[1] * ts[2] - tz[2] * ts[1], tz[2] * ts[0] - tz[0] * ts[2], tz[0] * ts[1] - tz[1] * ts[0]]
    const l = Math.hypot(...n) || 1
    n = n.map((x) => x / l)
    // outward: away from the cabin's centre line
    const out = [p[0], p[1] - (spec.belt - 0.2), 0]
    if (n[0] * out[0] + n[1] * out[1] < 0) n = n.map((x) => -x)
    return [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d]
  }
  return { P, off, height }
}

function patch(parts, name, cabin, z0, z1, nz, s0, s1, ns, d, colour) {
  const rows = []
  for (let r = 0; r <= nz; r++) {
    const z = z0 + ((z1 - z0) * r) / nz
    const row = []
    // s from high to low: the faces' winding points outward
    for (let k = ns; k >= 0; k--) row.push(cabin.off(z, s0 + ((s1 - s0) * k) / ns, d))
    rows.push(row)
  }
  parts.grid(name, rows, colour)
}

// ---------------------------------------------------------------- wheels

/** A wheel about the x axis, outer face at +x: tyre, sidewall, steel rim and a hub cap with five vents. */
function wheel(parts, spec, seg, detail) {
  const R = spec.wheelR,
    w = spec.tyreW / 2,
    C = spec.colours
  const rim = R * 0.62
  const tyre = [
    [rim, -w * 0.92, C.tyre],
    [R * 0.9, -w, C.tyre],
    [R * 0.985, -w * 0.82, C.tyre],
    [R, -w * 0.4, C.tyre],
    [R, w * 0.4, C.tyre],
    [R * 0.985, w * 0.82, C.tyre],
    [R * 0.9, w, C.tyre],
    [rim, w * 0.92, C.rim],
  ]
  const hub = detail
    ? [
        [rim, w * 0.92, C.rim],
        [rim * 0.9, w * 0.7, C.rim],
        [rim * 0.78, w * 0.84, C.chrome],
        [rim * 0.55, w * 1.0, C.chrome],
        [rim * 0.25, w * 1.08, C.chrome],
        [0.001, w * 1.1, C.chrome],
      ]
    : [
        [rim, w * 0.92, C.rim],
        [rim * 0.5, w, C.chrome],
        [0.001, w * 1.05, C.chrome],
      ]
  parts.lathe('wheel', [...tyre, ...hub.slice(1)], seg)
  // the inner face: a dark disc (the brake and hub seen through the arch)
  const inner = []
  for (let k = 0; k < seg; k++) {
    const a = (k / seg) * Math.PI * 2
    inner.push([-w * 0.92, rim * Math.cos(a), rim * Math.sin(a)])
  }
  parts.cap('wheel', inner, [-w * 0.6, 0, 0], C.trim, true)
  if (detail)
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2
      const r = rim * 0.66
      parts.box('wheel', [w * 0.97, r * Math.cos(a), r * Math.sin(a)], [0.02, 0.045, 0.06], C.trim)
    }
}

/** Wheel centres [x, y, z] in the car frame (front left, front right, rear left, rear right). */
export function wheelCentres(spec) {
  const x = spec.track / 2,
    y = spec.wheelR + spec.hover,
    z = spec.wheelbase / 2
  return [
    [x, y, z],
    [-x, y, z],
    [x, y, -z],
    [-x, y, -z],
  ]
}

// ---------------------------------------------------------------- details

function lightsAndTrim(parts, spec, shape, detail) {
  const C = spec.colours,
    { L, W } = shape,
    lift = spec.hover
  const zf = L * 0.985,
    zr = -L * 0.985
  // headlights (the lens part glows at night), indicators, grille
  const headY = spec.nose - 0.15 + lift
  for (const sx of [-1, 1]) {
    parts.pill('lights', [sx * W * 0.66, headY, zf - 0.01], [0.38, 0.15, 0.08], C.head, { seg: detail ? 12 : 8, n: 3.4, rows: 2 })
    parts.pill('lights', [sx * W * 0.9, headY - 0.01, zf - 0.07], [0.09, 0.13, 0.12], C.amber, { seg: 8, n: 3, rows: 2 })
    parts.pill('lights', [sx * W * 0.78, spec.tail - 0.14 + lift, zr + 0.01], [0.42, 0.2, 0.08], C.tailLight, { seg: detail ? 12 : 8, n: 3.4, rows: 2 })
  }
  if (spec.cabin === 'sedan') {
    // grille: black with a chrome surround
    parts.pill('trim', [0, headY - 0.01, zf + 0.0], [W * 0.82, 0.2, 0.05], C.chrome, { seg: 10, n: 4, rows: 2 })
    parts.pill('trim', [0, headY - 0.01, zf + 0.02], [W * 0.76, 0.15, 0.04], C.trim, { seg: 10, n: 4, rows: 2 })
    if (detail) for (let k = -3; k <= 3; k++) parts.box('trim', [k * 0.15, headY - 0.01, zf + 0.045], [0.02, 0.13, 0.01], C.chrome)
    // bumpers: dark, wrapping round, with a chrome rub strip
    for (const [z, sz] of [
      [L - 0.06, 1],
      [-L + 0.08, -1],
    ]) {
      parts.pill('trim', [0, spec.bottom + 0.2, z], [W * 2 * 0.96, 0.22, 0.2], C.trim, { seg: 12, n: 5, rows: 3 })
      parts.box('trim', [0, spec.bottom + 0.24, z + sz * 0.1], [W * 1.5, 0.035, 0.012], C.chrome)
    }
    // plates: blank (no characters), front and rear
    parts.box('trim', [0, spec.bottom + 0.2, L + 0.045], [0.5, 0.12, 0.01], C.plate)
    parts.box('trim', [0, spec.tail - 0.22, -L + 0.0], [0.32, 0.16, 0.012], C.plate)
    // side rub strips and door seams
    for (const sx of [-1, 1]) {
      const x = sx * (W * 0.985 + 0.005)
      parts.box('trim', [x, 0.56, -0.15], [0.03, 0.05, 2.5], C.trim)
      if (detail)
        for (const z of [spec.screen - 0.4, -0.38, -1.45]) {
          const at = W * shape.plan(z)
          parts.box('trim', [sx * (at * 0.995 + 0.002), 0.66, z], [0.006, 0.62, 0.012], C.trim)
        }
      // door handles
      if (detail)
        for (const z of [0.05, -0.9]) parts.box('trim', [sx * (W * 0.985 + 0.012), 0.88, z], [0.022, 0.03, 0.16], C.chrome)
      // mirrors: a paint shell on a dark arm, the glass face chrome
      const mz = spec.screen - 0.12
      parts.box('trim', [sx * (W * 0.95), spec.belt + 0.04, mz], [0.12, 0.04, 0.06], C.trim)
      parts.pill('paint', [sx * (W + 0.1), spec.belt + 0.1, mz], [0.15, 0.11, 0.08], C.paint, { seg: 8, n: 3, rows: 2 })
      parts.box('trim', [sx * (W + 0.1), spec.belt + 0.1, mz - 0.043], [0.12, 0.08, 0.006], C.chrome)
      // reverse light
      parts.box('lights', [sx * W * 0.45, spec.tail - 0.14 + lift, -L * 0.99], [0.16, 0.07, 0.02], C.head)
    }
  } else {
    // robotaxi: a light bar across the nose and the tail, chrome speed stripes, a fin, corner sensor pods
    parts.pill('lights', [0, headY + 0.06, zf - 0.02], [W * 1.1, 0.05, 0.06], C.amber, { seg: 8, n: 4, rows: 2 })
    parts.pill('lights', [0, spec.tail - 0.06 + lift, zr + 0.02], [W * 1.3, 0.05, 0.06], C.tailLight, { seg: 8, n: 4, rows: 2 })
    for (const sx of [-1, 1]) {
      const x = sx * (W * 0.99 + 0.004)
      for (const [y, h] of [
        [0.62, 0.028],
        [0.68, 0.016],
        [0.73, 0.01],
      ])
        parts.box('trim', [x, y + lift, -0.3], [0.012, h, 3.4], C.chrome)
      // a lit panel along the beltline and round the airlock door ring
      parts.box('lights', [sx * (W * 0.975 + 0.006), spec.belt - 0.08 + lift, 0.2], [0.01, 0.022, 2.4], C.sign)
      for (let k = 0; k < (detail ? 16 : 8); k++) {
        const a = (k / (detail ? 16 : 8)) * Math.PI * 2
        parts.box('trim', [sx * (W * 0.985 + 0.008), 0.62 + lift + 0.28 * Math.cos(a), -0.35 + 0.28 * Math.sin(a)], [0.014, 0.05, 0.11], C.chrome, a)
      }
      // corner sensor pods (dark glass with a lit ring)
      for (const z of [L - 0.35, -L + 0.4]) {
        parts.pill('trim', [sx * W * 0.72, shape.top(z) + 0.04 + lift, z], [0.14, 0.1, 0.18], C.trim, { seg: 10, n: 2.4, rows: 3 })
        parts.box('lights', [sx * W * 0.72, shape.top(z) + 0.04 + lift, z + (z > 0 ? 0.09 : -0.09)], [0.09, 0.018, 0.01], C.sign)
      }
    }
    // the tail fin and its lamp
    parts.pill('paint', [0, spec.deck + 0.2 + lift, -L + 0.5], [0.05, 0.36, 0.7], C.paint, { seg: 8, n: 2.6, rows: 4 })
    parts.box('lights', [0, spec.deck + 0.36 + lift, -L + 0.18], [0.055, 0.04, 0.05], C.tailLight)
    // skirt bumpers: chrome rails
    parts.pill('trim', [0, spec.bottom + 0.12 + lift, L - 0.05], [W * 1.85, 0.12, 0.16], C.chrome, { seg: 10, n: 5, rows: 2 })
    parts.pill('trim', [0, spec.bottom + 0.12 + lift, -L + 0.05], [W * 1.85, 0.12, 0.16], C.chrome, { seg: 10, n: 5, rows: 2 })
  }

}

function roofKit(parts, spec, shape, cabin, detail) {
  const C = spec.colours
  const zc = (spec.roofFront + spec.roofRear) / 2
  const top = cabin.P(zc, 0.5)[1] + 0.01
  if (spec.roofKit === 'sign') {
    // a plain roof light: a dark base and a lit lens box (no lettering)
    parts.box('trim', [0, top + 0.02, zc + 0.15], [0.5, 0.04, 0.22], C.trim)
    parts.pill('lights', [0, top + 0.13, zc + 0.15], [0.72, 0.2, 0.24], C.sign, { seg: detail ? 10 : 6, n: 5, rows: 2 })
  } else {
    // the sensor mast: a chrome stem and a spinning-scanner puck (dark glass, a lit ring)
    const mz = spec.roofFront - 0.25
    const y0 = cabin.P(mz, 0.5)[1]
    parts.box('trim', [0, y0 + 0.06, mz], [0.12, 0.14, 0.12], C.chrome)
    parts.pill('trim', [0, y0 + 0.2, mz], [0.34, 0.14, 0.34], C.trim, { seg: detail ? 16 : 8, n: 2, rows: 2 })
    parts.pill('lights', [0, y0 + 0.2, mz], [0.36, 0.03, 0.36], C.sign, { seg: detail ? 16 : 8, n: 2, rows: 1 })
  }
}

function interior(parts, spec, detail) {
  const C = spec.colours,
    lift = spec.hover
  if (spec.cabin === 'sedan') {
    // front bench in two seats, a rear bench, headrests, a dashboard, a steering wheel at the front left, a partition
    for (const sx of [-1, 1]) {
      parts.box('trim', [sx * 0.38, 0.62, 0.05], [0.5, 0.18, 0.5], C.seat)
      parts.box('trim', [sx * 0.38, 0.95, -0.2], [0.5, 0.6, 0.12], C.seat, -0.18)
      parts.box('trim', [sx * 0.38, 1.3, -0.26], [0.26, 0.14, 0.1], C.seat)
    }
    parts.box('trim', [0, 0.62, -1.05], [1.4, 0.18, 0.5], C.seat)
    parts.box('trim', [0, 0.95, -1.32], [1.45, 0.62, 0.12], C.seat, -0.22)
    parts.box('trim', [0, 0.96, 0.5], [1.55, 0.12, 0.36], C.trim)
    if (detail) {
      // the wheel: a ring of eight short boxes
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2
        parts.box('trim', [0.38 + 0.17 * Math.cos(a), 1.02 + 0.17 * Math.sin(a) * 0.8, 0.3 - 0.17 * Math.sin(a) * 0.5], [0.06, 0.035, 0.035], C.trim, -0.6)
      }
      // the partition frame between the front and the rear
      parts.box('trim', [0, 1.28, -0.4], [1.4, 0.05, 0.04], C.trim)
    }
  } else {
    // no driver: two lounge benches facing each other and a table
    parts.box('trim', [0, 0.6 + lift, 0.45], [1.3, 0.2, 0.55], C.seat)
    parts.box('trim', [0, 0.88 + lift, 0.75], [1.3, 0.45, 0.14], C.seat, 0.2)
    parts.box('trim', [0, 0.6 + lift, -0.95], [1.3, 0.2, 0.55], C.seat)
    parts.box('trim', [0, 0.88 + lift, -1.25], [1.3, 0.45, 0.14], C.seat, -0.2)
    parts.box('trim', [0, 0.78 + lift, -0.25], [0.6, 0.04, 0.4], C.chrome)
  }
}

// ---------------------------------------------------------------- levels

/** The night light on the ground (additive): two head beams ahead, a red wash behind; a glow under a hover skirt. */
function beams(parts, spec, shape) {
  const C = spec.colours,
    { L } = shape
  const y = 0.03
  const black = [0, 0, 0]
  if (spec.wheels === 'skirt') {
    const ring = superRing(16, shape.W + 0.25, L + 0.2, 3).map(([x, z]) => [x, y, z])
    const c = C.beam.map((v) => v * 0.55)
    // a soft ellipse under the car: bright under, black at the rim
    parts.add('beam', [[0, y, 0], ...ring], ring.flatMap((_, k) => [0, 1 + ((k + 1) % ring.length), 1 + k]), (q, j) => (j ? black : c))
  }
  // each head beam: a soft cone on the road, bright along its axis, black at its edges and far end
  for (const sx of [-1, 1]) {
    const x = sx * shape.W * 0.6
    const ray = [
      [0, 0.2, 0.25],
      [5, 0.1, 1.1],
      [14, 0, 2.6],
    ]
    const P = [],
      col = []
    for (const [d, k, half] of ray) {
      const cx = x + sx * d * 0.06
      P.push([cx - half, y, L + d], [cx, y, L + d], [cx + half, y, L + d])
      // a robotaxi's lamps are marker lights: a fainter beam
      col.push(black, C.beam.map((v) => v * k * (spec.wheels === 'skirt' ? 0.4 : 1)), black)
    }
    const I = []
    for (let r = 0; r < 2; r++)
      for (let c = 0; c < 2; c++) {
        const a = r * 3 + c,
          b = a + 1,
          d = a + 3,
          e = a + 4
        I.push(a, d, e, a, e, b)
      }
    parts.add('beam', P, I, (q, j) => col[j])
  }
  const red = C.tailLight.map((v) => v * 0.22)
  parts.add(
    'beam',
    [
      [-shape.W, y, -L],
      [shape.W, y, -L],
      [shape.W * 1.2, y, -L - 2.4],
      [-shape.W * 1.2, y, -L - 2.4],
    ],
    [0, 2, 1, 0, 3, 2],
    (q, j) => (j < 2 ? red : black),
  )
}

/**
 * The parts of a vehicle at a level of detail:
 *   0  near: paint, trim, glass, lights, wheel (one wheel; four instances a car), beam
 *   1  mid:  body (paint, trim and opaque glass in one), lights, beam; wheels baked in
 *   2  far:  body (two boxes), lights
 * Returns { parts: { name: BufferGeometry }, triangles, wheel } (wheel: the wheel centres, LOD 0).
 */
export function buildVehicle(spec = CAB, lod = 0) {
  const parts = new Parts()
  const shape = bodyShape(spec)
  const C = spec.colours
  const lift = spec.hover
  const up = (rings) => (lift ? rings.map((r) => r.map(([x, y, z]) => [x, y + lift, z])) : rings)
  if (lod === 2) {
    const { L, W } = shape
    parts.box('body', [0, (spec.belt + spec.bottom) / 2 + lift, 0], [W * 1.96, spec.belt - spec.bottom, L * 1.96], C.paint)
    const zc = (spec.roofFront + spec.roofRear) / 2,
      len = spec.screen - spec.rearScreen
    parts.box('body', [0, (spec.roof + spec.belt) / 2 + lift, zc], [W * 1.6 * spec.tumble, spec.roof - spec.belt, len * 0.62], C.glass)
    parts.box('lights', [0, spec.nose - 0.15 + lift, L + 0.005], [W * 1.6, 0.14, 0.02], C.head)
    parts.box('lights', [0, spec.tail - 0.14 + lift, -L - 0.005], [W * 1.6, 0.16, 0.02], C.tailLight)
    if (spec.roofKit === 'sign') parts.box('lights', [0, spec.roof + 0.12, zc + 0.15], [0.7, 0.18, 0.22], C.sign)
    else parts.box('lights', [0, spec.roof + 0.16 + lift, spec.roofFront - 0.25], [0.36, 0.05, 0.36], C.sign)
    return done(parts)
  }
  const near = lod === 0
  const body = near ? 'paint' : 'body',
    trimPart = near ? 'trim' : 'body',
    glassPart = near ? 'glass' : 'body'
  const rings = up(bodyRings(spec, shape, near ? 28 : 12, near ? 0.085 : 0.34, near ? 8 : 3))
  parts.grid(body, rings, (q) => (q[1] - lift < spec.bottom + 0.12 ? C.trim : C.paint), { ring: true })
  const first = rings[0],
    last = rings[rings.length - 1]
  const mid = (r) => [0, r.reduce((s, p) => s + p[1], 0) / r.length, r[0][2]]
  parts.cap(body, first, [...mid(first).slice(0, 2), first[0][2] - 0.012], C.paint, true)
  parts.cap(body, last, [...mid(last).slice(0, 2), last[0][2] + 0.012], C.paint)
  // inner wheel-well liners (dark half cylinders round each wheel)
  for (const a of shape.axles)
    for (const sx of [-1, 1]) {
      const n = near ? 10 : 5
      const R = shape.archR - 0.01,
        rows = []
      for (const x of [sx * (spec.track / 2 - spec.tyreW / 2 - 0.06), sx * shape.W * 0.97]) {
        const row = []
        for (let k = 0; k <= n; k++) {
          const t = Math.PI * (k / n)
          row.push([x, spec.wheelR + lift + R * Math.sin(t) - 0.02, a + R * Math.cos(t)])
        }
        rows.push(row)
      }
      parts.grid(trimPart, rows, C.trim)
    }

  const cabin = cabinSurface(spec, shape)
  const lifted = (fn) => (z, s, d) => {
    const p = fn(z, s, d)
    return [p[0], p[1] + lift, p[2]]
  }
  const cab = { P: lifted((z, s) => cabin.P(z, s)), off: lifted(cabin.off) }
  const z0 = spec.rearScreen,
    z1 = spec.screen
  const nz = near ? 34 : 10,
    ns = near ? 16 : 8
  patch(parts, glassPart, cab, z0, z1, nz, 0, 1, ns, 0, C.glass)
  if (spec.cabin === 'sedan') {
    const d = 0.01,
      col = C.paint
    const rows = (a, b) => (near ? Math.max(2, Math.ceil((b - a) / 0.04)) : Math.max(1, Math.ceil((b - a) / 0.2)))
    // the roof panel with its rails, then the A, B and C pillars beside it (no overlaps: no z-fighting)
    const r0 = spec.roofRear - 0.04,
      r1 = spec.roofFront + 0.04
    patch(parts, body, cab, r0, r1, rows(r0, r1), 0.17, 0.83, near ? 12 : 6, d, col)
    for (const [s0, s1] of [
      [0, 0.17],
      [0.83, 1],
    ]) {
      patch(parts, body, cab, spec.roofFront, spec.screen, rows(spec.roofFront, spec.screen), s0, s1, 3, d, col)
      patch(parts, body, cab, -0.44, -0.3, 1, s0, s1, 3, d, col)
      patch(parts, body, cab, spec.rearScreen, spec.roofRear + 0.32, rows(spec.rearScreen, spec.roofRear + 0.32), s0, s1, 3, d, col)
      if (near) patch(parts, trimPart, cab, spec.rearScreen + 0.05, spec.screen - 0.05, 12, s0 < 0.5 ? 0 : 0.985, s0 < 0.5 ? 0.015 : 1, 1, 0.014, C.chrome)
    }
  } else {
    // the canopy's chrome spine and a sill rail
    patch(parts, trimPart, cab, spec.rearScreen + 0.15, spec.screen - 0.2, near ? 20 : 6, 0.49, 0.51, 1, 0.006, C.chrome)
    for (const [s0, s1] of [
      [0, 0.02],
      [0.98, 1],
    ])
      patch(parts, trimPart, cab, spec.rearScreen + 0.05, spec.screen - 0.05, near ? 16 : 5, s0, s1, 1, 0.01, C.chrome)
  }
  roofKit(parts, spec, shape, cab, near)
  lightsAndTrim(parts, spec, shape, near)
  if (near) interior(parts, spec, near)
  else {
    // mid range: the lights on the body part where they do not glow; the head and tail lamps stay in 'lights'
    if (spec.cabin === 'sedan') {
      for (const [z, sz] of [
        [shape.L - 0.06, 1],
        [-shape.L + 0.08, -1],
      ])
        parts.box('body', [0, spec.bottom + 0.2, z + sz * 0.02], [shape.W * 1.9, 0.2, 0.18], C.trim)
    }
  }
  // the parts that remain the same in name at mid range
  if (!near) {
    for (const k of ['trim', 'paint', 'glass']) {
      const t = parts.parts[k]
      if (!t) continue
      const b = parts.part('body'),
        base = b.p.length / 3
      b.p.push(...t.p)
      b.n.push(...t.n)
      b.c.push(...t.c)
      for (const i of t.i) b.i.push(base + i)
      delete parts.parts[k]
    }
  }
  if (spec.wheels === 'wheels') {
    if (near) wheel(parts, spec, 26, true)
    else {
      // baked: four static wheels in the body part
      const tmp = new Parts()
      wheel(tmp, spec, 10, false)
      const w = tmp.parts.wheel
      const b = parts.part('body')
      for (const [x, y, z] of wheelCentres(spec)) {
        const base = b.p.length / 3,
          flip = x < 0 ? -1 : 1
        for (let k = 0; k < w.p.length; k += 3) b.p.push(flip * w.p[k] + x, w.p[k + 1] + y, flip * w.p[k + 2] + z)
        for (let k = 0; k < w.n.length; k += 3) b.n.push(flip * w.n[k], w.n[k + 1], flip * w.n[k + 2])
        b.c.push(...w.c)
        for (const i of w.i) b.i.push(base + i)
      }
    }
  } else {
    // wheel spats (paint) and the hover skirt: a lit band round the bottom
    for (const a of shape.axles)
      for (const sx of [-1, 1]) parts.pill(body, [sx * (shape.W * 0.9), spec.wheelR + lift + 0.04, a], [0.12, spec.wheelR * 1.2, shape.archR * 2.02], C.paint, { seg: near ? 12 : 6, n: 2.4, rows: near ? 5 : 2 })
    const ring = superRing(near ? 40 : 16, shape.W * 0.99, shape.L * 0.97, 4)
    const rows = [0.02, 0.07].map((dy) => ring.map(([x, z]) => [x, spec.bottom - 0.04 + lift + dy, z]))
    parts.grid('lights', rows, C.sign, { ring: true })
  }
  if (lod < 2) beams(parts, spec, shape)
  return done(parts, near ? wheelCentres(spec) : null)
}

function done(parts, wheel = null) {
  const geometries = parts.geometries()
  let triangles = 0
  const per = {}
  for (const [k, g] of Object.entries(geometries)) {
    per[k] = g.index.count / 3
    if (k !== 'wheel') triangles += per[k]
  }
  // a car's triangles: four wheels at LOD 0
  if (per.wheel) triangles += 4 * per.wheel
  return { parts: geometries, triangles, perPart: per, wheel }
}
