// Drift City's props and building families as signed distance fields in JS,
// baked once to meshes (src/engine/sdf-mesh.js) and drawn as instances: the
// Dreams rule of the convergence plan (author as SDF, display a bake). The
// tea stall is Drift's own prop, ported from scene.wgsl propSDF case 1
// (drift-city/src/scene.wgsl, "a tea stall: a counter under a striped
// awning, a glowing kettle"); the crystal, organic, pagoda and walker forms
// are written for this world after the families Drift dispatches in cellSDF.
// Design and costs: docs/titan-world-20261214.md.
import { BufferGeometry, Color, Float32BufferAttribute, Uint32BufferAttribute } from 'three'
import { meshSDF } from '../engine/sdf-mesh.js'

const len = (x, y, z = 0) => Math.hypot(x, y, z)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export function sdBox(px, py, pz, bx, by, bz) {
  const qx = Math.abs(px) - bx,
    qy = Math.abs(py) - by,
    qz = Math.abs(pz) - bz
  return len(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, Math.max(qy, qz)), 0)
}
export function sdSeg(px, py, pz, ax, ay, az, bx, by, bz) {
  const pax = px - ax,
    pay = py - ay,
    paz = pz - az,
    bax = bx - ax,
    bay = by - ay,
    baz = bz - az
  const h = clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1)
  return len(pax - bax * h, pay - bay * h, paz - baz * h)
}
const smin = (a, b, k) => {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1)
  return b + (a - b) * h - k * h * (1 - h)
}
// Hexagonal prism (iq): half width h.x across flats, half height h.y, axis y.
function sdHex(px, py, pz, r, hy) {
  const kx = -0.8660254,
    ky = 0.5,
    kz = 0.57735
  let x = Math.abs(px),
    z = Math.abs(pz)
  const d0 = 2 * Math.min(kx * x + ky * z, 0)
  x -= d0 * kx
  z -= d0 * ky
  const dx = len(x - clamp(x, -kz * r, kz * r), z - r) * Math.sign(z - r)
  const dy = Math.abs(py) - hy
  return Math.min(Math.max(dx, dy), 0) + len(Math.max(dx, 0), Math.max(dy, 0))
}

/** Drift's tea stall (scene.wgsl propSDF case 1): [distance, part] with part 5 wood, 3 awning, 4 kettle. */
export function teaStall(x, y, z) {
  let d = sdBox(x, y - 0.55, z, 1.3, 0.55, 0.45) - 0.02,
    m = 5
  for (let i = 0; i < 4; i++) {
    const px = i & 1 ? 1.35 : -1.35,
      pz = i & 2 ? 0.5 : -0.5
    d = Math.min(d, sdSeg(x, y, z, px, 0, pz, px, 2.35 - 0.25 * pz, pz) - 0.04)
  }
  const aw = sdBox(x, y - 2.35 + 0.25 * z, z, 1.55, 0.03, 0.85)
  if (aw < d) [d, m] = [aw, 3]
  const kt = Math.max(len(x - 0.6, z) - 0.15, Math.abs(y - 1.25) - 0.14)
  if (kt < d) [d, m] = [kt, 4]
  return [d, m]
}

// A crystal tower cluster (Drift typ 3, the crystal gardens): five leaning hexagonal prisms with pointed tips,
// in a 7 m lot, 40 m tall at scale 1 (instances scale y by h / 40).
function crystal(x, y, z) {
  const spikes = [
    [0, 0, 1.7, 40, 0, 0],
    [1.6, 0.6, 1.0, 27, 0.1, 0.06],
    [-1.4, 1.1, 1.1, 31, -0.08, 0.1],
    [0.4, -1.7, 0.9, 22, 0.05, -0.12],
    [-1.2, -1.2, 0.8, 18, -0.1, -0.06],
  ]
  let d = 1e9
  for (const [cx, cz, r, h, lx, lz] of spikes) {
    const qx = x - cx - lx * y,
      qz = z - cz - lz * y
    const body = sdHex(qx, y - h * 0.42, qz, r, h * 0.42)
    // a pointed tip: the prism cut by a cone above 0.84 h
    const tip = (y - h) * 0.45 + len(qx, qz) * 0.9
    d = Math.min(d, Math.max(body, tip, -y))
    d = Math.min(d, Math.max(sdHex(qx, y - h * 0.6, qz, r, h * 0.4), tip))
  }
  return [d, 0]
}

// An organic tower (Drift typ 8, scene.wgsl organic()): one smooth column that sways as it rises and narrows by a
// third to a rounded cap, 60 m at scale 1 (Drift's c.v and c.s fixed at 0.5 and 0: one bake serves every tower).
// An earlier bake here was a stack of six bulbs; from above it read as a dark caterpillar (owner's screenshot,
// 2026-12-15).
function organic(x, y, z) {
  const h = 60,
    amp = 1.5 * clamp(y / 30, 0, 1) ** 2 * (3 - 2 * clamp(y / 30, 0, 1)),
    qx = x - Math.sin(y * 0.045) * amp,
    qz = z - Math.cos(y * 0.038) * amp + amp,
    r0 = 4.5,
    R = r0 * (1 - 0.3 * clamp(y / h, 0, 1)) * (1 + 0.07 * Math.sin(y * 0.19))
  let d = Math.max(Math.hypot(qx, qz) - R, y - h) * 0.8
  d = smin(d, (len(qx, (y - h) * 1.5, qz) - r0 * 0.7) / 1.5, 1.5)
  return [Math.max(d, -y, y - 61), 0]
}

// A pagoda (Drift typ 11 with fl & 3 = 1): five tiers, flared eaves, a finial, 47 m.
function pagoda(x, y, z) {
  let d = 1e9,
    m = 0
  const tiers = 5
  for (let k = 0; k < tiers; k++) {
    const y0 = k * 8,
      w = 9 - k * 1.3
    const wall = sdBox(x, y - y0 - 3, z, w * 0.72, 3, w * 0.72)
    if (wall < d) [d, m] = [wall, 0]
    // a roof slab that curls up at its corners
    const e = Math.max(Math.abs(x), Math.abs(z))
    const curl = 0.035 * Math.max(0, e - w * 0.5) ** 2
    const roof = sdBox(x, y - y0 - 6.6 - curl + 0.12 * (w - e), z, w, 0.35, w)
    if (roof < d) [d, m] = [roof, 1]
  }
  const fin = sdSeg(x, y, z, 0, 40, 0, 0, 47, 0) - 0.35
  if (fin < d) [d, m] = [fin, 1]
  return [Math.max(d, -y), m]
}

// A walker in a pressure suit with weighted boots and a pack (Drift's loper, much simplified): 1.9 m.
function walker(x, y, z) {
  let d = sdSeg(x, y, z, 0, 1.0, 0, 0, 1.45, 0) - 0.24,
    m = 0
  const helmet = len(x, y - 1.72, z - 0.02) - 0.2
  if (helmet < d) [d, m] = [helmet, 1]
  const pack = sdBox(x, y - 1.3, z + 0.27, 0.19, 0.27, 0.1) - 0.03
  if (pack < d) [d, m] = [pack, 2]
  for (const s of [-1, 1]) {
    const leg = sdSeg(x, y, z, 0.12 * s, 0.95, 0, 0.13 * s, 0.14, 0.04 * s) - 0.1
    if (leg < d) [d, m] = [leg, 0]
    const boot = sdBox(x - 0.13 * s, y - 0.08, z - 0.06, 0.08, 0.08, 0.14) - 0.02
    if (boot < d) [d, m] = [boot, 3]
    const arm = sdSeg(x, y, z, 0.3 * s, 1.42, 0, 0.34 * s, 0.95, 0.05) - 0.075
    if (arm < d) [d, m] = [arm, 0]
  }
  return [d, m]
}

const lin = (h) => new Color(h).convertSRGBToLinear().toArray()
const PALETTES = {
  teaStall: (p, part) =>
    part === 4
      ? lin('#ffb347').map((c) => c * 2.2)
      : part === 3
        ? Math.floor((p[0] + 1.55) * 2.6) % 2
          ? lin('#c43b2c')
          : lin('#eadcc0')
        : lin('#6b4a33'),
  crystal: (p) => {
    const t = clamp(p[1] / 40, 0, 1)
    const a = lin('#5f6fa8'),
      b = lin('#bfe9ff')
    return a.map((c, i) => (c + (b[i] - c) * t) * 1.15)
  },
  // Drift material 15 is pale concrete floor bands (#ddd9cf) and dark glass ribbons (#22303a), one floor every 4.2 m.
  // The bake's cells (1.5 to 3 m) cannot hold a 4.2 m stripe, so the bake takes their mean as seen from a distance,
  // a little lighter at the cap where Drift's column has no ribbon.
  organic: (p) => {
    const a = lin('#ddd9cf'),
      b = lin('#22303a'),
      k = p[1] > 57 ? 0.15 : 0.5
    return a.map((c, i) => c + (b[i] - c) * k)
  },
  pagoda: (p, part) => (part === 1 ? lin('#3a4c46') : lin('#8a2f26')),
  walker: (p, part) => (part === 1 ? lin('#e8c070') : part === 2 ? lin('#3a3f48') : part === 3 ? lin('#26282c') : lin('#d9d4c8')),
}

export const TITAN_FORMS = Object.freeze({
  teaStall: { field: teaStall, box: [-1.8, -0.05, -1.1, 1.8, 2.7, 1.1], cells: 40, palette: PALETTES.teaStall },
  crystal: { field: crystal, box: [-4.5, -0.1, -4.5, 4.5, 41, 4.5], cells: 48, palette: PALETTES.crystal },
  organic: { field: organic, box: [-8.5, -0.1, -8.5, 8.5, 61.5, 8.5], cells: 40, palette: PALETTES.organic },
  pagoda: { field: pagoda, box: [-9.6, -0.1, -9.6, 9.6, 47.5, 9.6], cells: 56, palette: PALETTES.pagoda },
  walker: { field: walker, box: [-0.5, -0.05, -0.45, 0.5, 1.95, 0.45], cells: 28, palette: PALETTES.walker },
})

const bakes = new Map()
/** Bake a form (cached per page): positions, normals, colors, indices. */
export function bakeTitanForm(name, cells) {
  const form = TITAN_FORMS[name]
  const n = cells ?? form.cells
  const key = name + '/' + n
  if (!bakes.has(key))
    bakes.set(
      key,
      meshSDF((x, y, z) => form.field(x, y, z)[0], form.box, n, {
        occlusion: 0.6,
        color: (p, nrm, occ) => form.palette(p, form.field(p[0], p[1], p[2])[1]).map((c) => c * (0.55 + 0.45 * occ)),
      }),
    )
  return bakes.get(key)
}

export function bakeGeometry(bake) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(bake.positions, 3))
  g.setAttribute('normal', new Float32BufferAttribute(bake.normals, 3))
  g.setAttribute('color', new Float32BufferAttribute(bake.colors, 3))
  g.setIndex(new Uint32BufferAttribute(bake.indices, 1))
  g.computeBoundingSphere()
  return g
}

// Drift's sdCrystal (scene.wgsl): a hexagonal prism of inradius r with a pointed tip at h, cut 1 m under the ground.
function sdCrystal(px, py, pz, r, h) {
  const qx = Math.abs(px),
    qz = Math.abs(pz)
  const hr = Math.max(qx * 0.866025 + qz * 0.5, qz)
  const k = 1.9
  const tip = (py - h + k * hr) / Math.sqrt(1 + k * k)
  return Math.max(Math.max(hr - r, tip), -py - 1)
}
// Drift's smin (scene.wgsl: the quadratic one, k * 0.25)
const sminQ = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}
/**
 * Drift's megatower (scene.wgsl giantSDF for a plain giant block: cluster(), prepCluster(), the smoothed foot): a
 * twisted crystal of height gh and six leaning satellite crystals, all from Drift's hashes for the block bw (the
 * block wrapped to 0..95). hsh: titan-gen.js hsh. Returns { field(x, y, z) -> [d, 0], box, h, s1, s2 } in metres,
 * origin at the block's centre on the ground. The advertising screens (adScreen, material 62) are not part of it.
 */
export function driftGiant(hsh, bw) {
  const gh = 150 + 110 * hsh(bw[0], bw[1], 21),
    s1 = hsh(bw[0], bw[1], 22),
    s2 = hsh(bw[0], bw[1], 23)
  const seed = bw[0] * 1301 + bw[1] * 7411
  const r = 12 + 4 * s1,
    n = 6,
    spread = 12,
    tilt = 0.2 + 0.14 * s2,
    satH = gh * 0.5,
    tw = 0.002
  const sats = []
  for (let i = 0; i < n; i++) {
    const az = ((i + hsh(seed, i, 30) * 0.6) / n) * 2 * Math.PI
    const od = spread * (0.6 + 0.4 * hsh(seed, i, 31))
    const tl = tilt * (0.6 + 0.4 * hsh(seed, i, 32))
    sats.push([Math.cos(az) * od, Math.sin(az) * od, Math.cos(az), Math.sin(az), Math.cos(tl), Math.sin(tl), satH * (0.55 + 0.45 * hsh(seed, i, 33)), r * (0.35 + 0.25 * hsh(seed, i, 34))])
  }
  const ph = seed & 7
  const field = (x, y, z) => {
    const a = y * tw,
      c = Math.cos(a),
      s = Math.sin(a)
    const rr = r * (1 + 0.03 * Math.sin(y * 0.3 + ph))
    let d = sdCrystal(c * x - s * z, y, s * x + c * z, rr, gh) * 0.85
    for (const [ax, az, ca, sa, bx, by, bh, br] of sats) {
      const q0x = x - ax,
        q0z = z - az
      const qx = ca * q0x + sa * q0z,
        qz = -sa * q0x + ca * q0z
      d = sminQ(d, sdCrystal(bx * qx - by * y, by * qx + bx * y, qz, br, bh), r * 0.5)
    }
    // the foot: a flattened ellipsoid 60 m across, 12 m high, smoothed in
    d = sminQ(d, (Math.hypot(x / 30, y / 12, z / 30) - 1) * 12, 12)
    return [d, 0]
  }
  const R = spread + satH * Math.sin(tilt) + r + 4
  return { field, box: [-Math.max(R, 32), -1, -Math.max(R, 32), Math.max(R, 32), gh + 2, Math.max(R, 32)], h: gh, s1, s2 }
}

/**
 * Drift's ruin (scene.wgsl ruin(), cell type 4): a roofless shell of 0.9 m walls with a ragged top and slots every
 * 5 m, at half widths wx, wz (Drift's c.w * 0.7) and height h; s, v: Drift's cell hashes. Material 8 (stone with
 * moss: titan-city.js colours the bake). Returns field(x, y, z) -> [d, 0] and the box, in metres.
 */
export function driftRuin({ wx = 6, wz = 6, h = 30, s = 0.5, v = 0.5 } = {}) {
  const field = (x, y, z) => {
    const top = h + 3 * Math.sin(x * 1.1 + s * 9) + 2.5 * Math.sin(z * 1.4 + v * 5)
    let d = sdBox(x, y - (h * 0.5 + 2), z, wx, h * 0.5 + 2, wz)
    d = Math.max(d, (y - top) * 0.3)
    d = Math.max(d, -sdBox(x, y - (h * 0.5 + 4), z, wx - 0.9, h * 0.5 + 4, wz - 0.9))
    const wy = y - 5 * Math.round(y / 5)
    const slot = Math.max(Math.abs(wy) - 1.3, Math.min(Math.abs(x), Math.abs(z)) - 0.9)
    return [Math.max(d, -slot), 0]
  }
  return { field, box: [-wx - 0.5, -0.1, -wz - 0.5, wx + 0.5, h + 6, wz + 0.5] }
}
