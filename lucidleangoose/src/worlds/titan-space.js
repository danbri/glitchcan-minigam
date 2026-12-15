// The Saturn system for #titancity: Drift's space destinations other than Titan orbit (src/expedition/titan.js
// DESTS space 2 to 5: the system from above the ring plane, inside the B ring, Saturn's cloud tops, and the seven
// moons) as places on the shared engine, and the Grand tour's stops. Drift drew them with a full-screen ray marcher
// (space.wgsl); here they are meshes in the shared mesh pass, at their true sizes and distances in Drift's
// Titan-fixed frame (km; +Y Titan's north pole and the rings' normal, +X the sub-Saturn point, Saturn at
// [SAT_D, 0, 0]), turned and scaled into the scene by titan-city.js. Lighting is baked per vertex from the sun
// (Lambert, the rings' shadow on Saturn, Saturn's shadow on the rings), so the materials are unlit and the
// city's lights do not reach them. Colours and ring structure are Drift's (space.wgsl satShade, ringTau, ringCol;
// titan.js MOONS). No DOM. Docs: docs/titan-world-20261214.md section 11.14.
import {
  BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  RGBAFormat,
  SphereGeometry,
  SRGBColorSpace,
  UnsignedByteType,
} from 'three'

const DEG = Math.PI / 180
/** Drift's constants (km): Titan's radius, Saturn's distance, equatorial and polar radii. */
export const TR_KM = 2575
export const SAT_D = 1221870
export const SAT_R = 60268
export const SAT_RP = 54364
export const SAT_POS = Object.freeze([SAT_D, 0, 0])
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const len3 = (a) => Math.hypot(a[0], a[1], a[2])
const norm3 = (a) => mul3(a, 1 / (len3(a) || 1))
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const sst = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** Drift's moons (titan.js MOONS): orbit radius a (km), angle th from the Saturn-Titan line, inclination, radius. */
export const SPACE_MOONS = Object.freeze(
  [
    { id: 'mimas', name: 'Mimas', a: 185539, th: 40, inc: 0, r: 198, col: [0.64, 0.63, 0.61], glow: 0 },
    { id: 'enceladus', name: 'Enceladus', a: 237948, th: 205, inc: 0, r: 252, col: [0.98, 0.99, 1.0], glow: 0 },
    { id: 'tethys', name: 'Tethys', a: 294619, th: 110, inc: 0, r: 531, col: [0.94, 0.92, 0.87], glow: 0 },
    { id: 'dione', name: 'Dione', a: 377396, th: 300, inc: 0, r: 561, col: [0.8, 0.79, 0.77], glow: 0 },
    { id: 'rhea', name: 'Rhea', a: 527108, th: 64, inc: 0, r: 764, col: [0.3, 1.0, 0.88], glow: 1 },
    { id: 'hyperion', name: 'Hyperion', a: 1481010, th: 60, inc: 0, r: 135, col: [1.0, 0.42, 0.62], glow: 1 },
    { id: 'iapetus', name: 'Iapetus', a: 3560820, th: 150, inc: 15.5, r: 734, col: [0.7, 0.66, 0.6], glow: 0 },
  ].map((m) => {
    const t = m.th * DEG
    const pos = add3(SAT_POS, [-m.a * Math.cos(t), m.a * Math.sin(m.inc * DEG) * Math.sin(t), m.a * Math.sin(t) * Math.cos(m.inc * DEG)])
    return Object.freeze({ ...m, pos: Object.freeze(pos) })
  }),
)

/** Drift's space destinations (titan.js DESTS, space 2 to 5), with Drift's notes. */
export const SPACE_PLACES = Object.freeze([
  { id: 'saturn', name: 'Saturn system', space: 2, note: 'The Saturn system from above the ring plane. Titan orbits 1.22 million km out, in the plane of the rings, which is why they look edge-on from Titan\'s surface.' },
  { id: 'rings', name: 'Inside the rings', space: 4, note: '20 m above the B ring, 105,000 km from Saturn\'s centre. The main rings are about 280,000 km across but mostly only tens of metres thick: countless particles of water ice, from grains to boulders, each on its own orbit. Saturn fills a third of the sky.' },
  { id: 'clouds', name: 'Saturn\'s cloud tops', space: 5, note: '800 km above Saturn\'s clouds at 45 degrees north. Winds here reach hundreds of metres per second, stretching the clouds into bands; the rings arch across the southern sky and their shadow falls across the planet.' },
  { id: 'mimas', name: 'Mimas', space: 3, moon: 0, note: 'Mimas, 396 km across. The crater Herschel is 130 km wide, a third of the moon\'s diameter.' },
  { id: 'enceladus', name: 'Enceladus', space: 3, moon: 1, note: 'Enceladus, 504 km across and the most reflective body in the Solar System. Jets of water vapour and ice rise from the \'tiger stripe\' fractures near its south pole, from an ocean under the ice, and feed Saturn\'s E ring.' },
  { id: 'tethys', name: 'Tethys', space: 3, moon: 2, note: 'Tethys, 1,062 km across: the crater Odysseus is 450 km wide, and the canyon Ithaca Chasma runs about 2,000 km around the moon.' },
  { id: 'dione', name: 'Dione', space: 3, moon: 3, note: 'Dione, 1,123 km across. The bright wisps on its trailing side are ice cliffs along fractures, hundreds of metres high.' },
  { id: 'rhea', name: 'Rhea', space: 3, moon: 4, note: 'Rhea, 1,527 km across, Saturn\'s second largest moon: old, heavily cratered ice. In this story it has been made to glow.' },
  { id: 'hyperion', name: 'Hyperion', space: 3, moon: 5, note: 'Hyperion, about 360 by 266 by 205 km: so porous that it looks like a sponge, and it tumbles chaotically. It glows here too.' },
  { id: 'iapetus', name: 'Iapetus', space: 3, moon: 6, note: 'Iapetus, 1,469 km across: its leading side is as dark as coal and its trailing side bright as snow, and a ridge up to 13 km high runs along its equator.' },
].map((p) => Object.freeze(p)))

/** Drift's Grand tour (titan.js TOUR): Titan's orbit, its destinations, the Saturn system, then home. */
export const GRAND_TOUR = Object.freeze(['orbit', 'kraken', 'ligeia', 'xanadu', 'selk', 'huygens', 'shangrila', 'sotra', 'saturn', 'rings', 'clouds', 'enceladus', 'iapetus', 'ontario', 'menrva', 'market_1'])

export const spacePlace = (id) => SPACE_PLACES.find((p) => p.id === String(id ?? '').toLowerCase()) ?? null

// ---- Drift's cameras for the space destinations (titan.js startTrip, moonViewPos, ringPoint, cloudView) ----
const RING_VIEW = { r: 105000, a: 3.4, h: 0.02 }
const satSurfaceR = (lat) => {
  const c = Math.cos(lat),
    s = Math.sin(lat)
  return 1 / Math.sqrt((c * c) / (SAT_R * SAT_R) + (s * s) / (SAT_RP * SAT_RP))
}
function moonViewPos(m, s) {
  const away = norm3(sub3(m.pos, SAT_POS))
  let side = sub3(away, mul3(s, dot3(away, s)))
  if (len3(side) < 1e-3) side = cross3([0, 1, 0], s)
  if (m.id === 'iapetus') {
    const rel = sub3(m.pos, SAT_POS),
      vel = norm3([rel[2], 0, -rel[0]])
    const d = norm3(sub3(s, mul3(vel, dot3(s, vel))))
    return add3(m.pos, mul3(norm3(add3(mul3(d, 0.9), mul3(norm3(cross3(d, vel)), 0.45))), m.r * 3.4))
  }
  const k = SPACE_MOONS.indexOf(m),
    far = clamp(Math.pow(600 / m.r, 0.35), 0.8, 1.7)
  const up = [0, 0.25 * Math.sin(k * 1.9), 0],
    sw = 0.3 + 0.25 * Math.cos(k * 2.3)
  return add3(m.pos, mul3(norm3(add3(add3(mul3(s, sw), mul3(norm3(side), 0.9)), add3(up, mul3(away, 0.25)))), m.r * 3.4 * far))
}

/**
 * Drift's view of a space destination, in Drift's frame (km): { eye, look, up, focus, radius }. sun: the sun's
 * direction in Drift's frame (Drift's NAV.sunT). focus: the body the view orbits (its centre); radius: its size.
 */
export function spaceView(id, sun = [0.6, 0.3, 0.7]) {
  const p = spacePlace(id)
  if (!p) return null
  const s = norm3(sun)
  if (p.space === 2) {
    const az = 35 * DEG,
      el = 14 * DEG,
      dist = 620000
    const eye = add3(SAT_POS, [dist * Math.cos(el) * Math.cos(az), dist * Math.sin(el), dist * Math.cos(el) * Math.sin(az)])
    return { eye, look: SAT_POS.slice(), up: [0, 1, 0], focus: SAT_POS.slice(), radius: SAT_R }
  }
  if (p.space === 4) {
    const side = s[1] < 0 ? -1 : 1
    const eye = [SAT_POS[0] + RING_VIEW.r * Math.cos(RING_VIEW.a), RING_VIEW.h * side, SAT_POS[2] + RING_VIEW.r * Math.sin(RING_VIEW.a)]
    const tg = [-Math.sin(RING_VIEW.a), 0, Math.cos(RING_VIEW.a)]
    // Drift looks along the ring, a little down; the orbit target 1 km ahead
    const look = add3(eye, add3(tg, [0, -0.06 * side, 0]))
    return { eye, look, up: [0, side, 0], focus: look, radius: 0.02, ring: true }
  }
  if (p.space === 5) {
    const lat = 45 * DEG,
      alt = 800,
      yaw = 0,
      pitch = 0.12
    const L = Math.atan2(s[2], s[0]) + 0.5
    const d = [Math.cos(lat) * Math.cos(L), Math.sin(lat), Math.cos(lat) * Math.sin(L)]
    const P = add3(SAT_POS, mul3(d, satSurfaceR(lat) + alt))
    const E = norm3([-Math.sin(L), 0, Math.cos(L)]),
      N = cross3(E, d),
      S = mul3(N, -1)
    const H = norm3(add3(mul3(S, Math.cos(yaw)), mul3(E, Math.sin(yaw))))
    const F = norm3(add3(mul3(H, Math.cos(pitch)), mul3(d, Math.sin(pitch))))
    return { eye: P, look: add3(P, mul3(F, 1000)), up: d, focus: add3(P, mul3(F, 1000)), radius: alt }
  }
  const m = SPACE_MOONS[p.moon]
  return { eye: moonViewPos(m, s), look: m.pos.slice(), up: [0, 1, 0], focus: m.pos.slice(), radius: m.r }
}

// ---- Drift's ring structure (space.wgsl ringTau, ringCol), without the pixel-footprint fade ----
export function ringTau(r) {
  const x = r / SAT_R
  let t = 0
  if (x > 1.11 && x < 1.236) t = 0.02
  else if (x >= 1.239 && x < 1.527) t = 0.08 + 0.06 * Math.sin(x * 900)
  else if (x >= 1.527 && x < 1.951) t = 1.6 + 0.9 * Math.sin(x * 260) * Math.sin(x * 41)
  else if (x >= 1.951 && x < 2.025) t = 0.08 + 0.05 * Math.sin(x * 1200)
  else if (x >= 2.025 && x < 2.27) t = Math.abs(x - 2.214) < 0.0045 ? 0.02 : 0.55 + 0.15 * Math.sin(x * 500)
  else if (Math.abs(x - 2.326) < 0.0015) t = 0.5
  return Math.max(t, 0)
}
export function ringCol(r) {
  const x = r / SAT_R
  if (x < 1.527) return [0.6, 0.55, 0.5]
  if (x < 1.951) return [0.86, 0.77, 0.62]
  return [0.78, 0.72, 0.62]
}
export const RING_IN = 1.11 * SAT_R
export const RING_OUT = 2.33 * SAT_R

// a small hash noise (Drift's fbm stands in: bands, twists), deterministic
const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const vnoise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    fx = x - i,
    fy = y - j
  const u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy)
  const a = hash(i, j),
    b = hash(i + 1, j),
    c = hash(i, j + 1),
    d = hash(i + 1, j + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
const fbm2 = (x, y) => vnoise(x, y) * 0.5 + vnoise(x * 2.1, y * 2.1) * 0.25 + vnoise(x * 4.3, y * 4.3) * 0.125 + 0.0625

/** Saturn's albedo at a latitude and longitude (radians): Drift's satShade bands, the polar hexagon. */
export function saturnAlbedo(lat, lon) {
  const tw = fbm2(Math.cos(lon) * 3 + 5, lat * 40)
  const k = 0.5 + 0.5 * Math.sin(lat * 22 + tw * 2.5)
  let c = [0.93 + (0.76 - 0.93) * k, 0.83 + (0.58 - 0.83) * k, 0.62 + (0.36 - 0.62) * k]
  const eq = sst(0.25, 0, Math.abs(lat)) * 0.5
  c = c.map((v, i) => v + ([0.97, 0.9, 0.72][i] - v) * eq)
  const phi = ((lon % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)
  const hx = Math.cos(0.5236) / Math.cos(phi - Math.floor(phi / 1.0472) * 1.0472 - 0.5236)
  const pr = (Math.PI / 2 - lat) / 0.26
  if (lat >= 0 && pr <= hx) c = [0.36, 0.45, 0.55]
  return c
}

function dataTexture(w, h, fill) {
  const data = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = fill(x, y)
      const i = 4 * (y * w + x)
      data[i] = clamp(Math.round(c[0] * 255), 0, 255)
      data[i + 1] = clamp(Math.round(c[1] * 255), 0, 255)
      data[i + 2] = clamp(Math.round(c[2] * 255), 0, 255)
      data[i + 3] = clamp(Math.round((c[3] ?? 1) * 255), 0, 255)
    }
  const t = new DataTexture(data, w, h, RGBAFormat, UnsignedByteType)
  t.colorSpace = SRGBColorSpace
  t.magFilter = LinearFilter
  t.minFilter = LinearFilter
  t.flipY = false
  t.needsUpdate = true
  return t
}

const unlit = (extra = {}) => new MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: true, ...extra })

/**
 * The bodies, in Drift's frame (km) inside the returned group (the caller scales and turns the group into the
 * scene). light(sunDrift) bakes the sun's light into the vertex colours; near(eyeDrift) moves the ring patch and the
 * ring's ice under an eye close to the ring plane, and gives the distance (km) to the nearest surface.
 */
export function createSaturnSystem({ lite = false } = {}) {
  const group = new Group()
  group.name = 'Saturn system (Drift)'
  const disposables = []
  const keep = (...x) => (disposables.push(...x), x[0])

  // ---- Saturn: an oblate sphere with Drift's bands in a texture, lit per vertex (with the rings' shadow) ----
  const satTex = keep(dataTexture(lite ? 256 : 512, lite ? 128 : 256, (x, y, w = lite ? 256 : 512, h = lite ? 128 : 256) => {
    const lon = ((x + 0.5) / w) * Math.PI * 2 - Math.PI,
      lat = Math.PI / 2 - ((y + 0.5) / h) * Math.PI
    return saturnAlbedo(lat, lon)
  }))
  const satGeo = keep(new SphereGeometry(SAT_R, lite ? 96 : 160, lite ? 48 : 96))
  satGeo.scale(1, SAT_RP / SAT_R, 1)
  const satMat = keep(unlit({ map: satTex, name: 'Saturn' }))
  const saturn = new Mesh(satGeo, satMat)
  saturn.name = 'Saturn'
  saturn.position.fromArray(SAT_POS)
  satGeo.setAttribute('color', new Float32BufferAttribute(new Float32Array(satGeo.attributes.position.count * 3).fill(1), 3))
  group.add(saturn)

  // ---- the rings: an annulus, Drift's optical depth as alpha and its colours, lit per vertex ----
  const RW = 2048
  const ringTex = keep(dataTexture(RW, 1, (x) => {
    const r = RING_IN + ((x + 0.5) / RW) * (RING_OUT - RING_IN)
    const tau = ringTau(r)
    return [...ringCol(r), 1 - Math.exp(-tau * 1.4)]
  }))
  function annulus(rIn, rOut, radial, around, cx = 0, cz = 0) {
    const pos = [],
      uv = [],
      idx = []
    for (let j = 0; j <= radial; j++) {
      const r = rIn + ((rOut - rIn) * j) / radial
      for (let i = 0; i <= around; i++) {
        const a = (i / around) * Math.PI * 2
        pos.push(cx + r * Math.cos(a), 0, cz + r * Math.sin(a))
        uv.push((r - RING_IN) / (RING_OUT - RING_IN), 0.5)
      }
    }
    for (let j = 0; j < radial; j++)
      for (let i = 0; i < around; i++) {
        const a = j * (around + 1) + i,
          b = a + 1,
          c = a + around + 1,
          d = c + 1
        idx.push(a, c, b, b, c, d)
      }
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setAttribute('color', new Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3))
    g.setIndex(idx)
    g.computeBoundingSphere()
    return g
  }
  const ringGeo = keep(annulus(RING_IN, RING_OUT, 24, lite ? 192 : 384))
  const ringMat = keep(unlit({ map: ringTex, transparent: true, depthWrite: false, side: DoubleSide, name: 'Saturn rings' }))
  const rings = new Mesh(ringGeo, ringMat)
  rings.name = 'Saturn rings'
  rings.position.fromArray(SAT_POS)
  rings.renderOrder = 2
  group.add(rings)

  // ---- a ring patch under an eye near the ring plane: a polar grid centred under the eye (float32 holds its
  // vertices near the eye to millimetres, where the whole annulus is ~10 m off at 100,000 km from Saturn) ----
  const PR = 48,
    PA = 96
  const patchGeo = keep(new BufferGeometry())
  {
    const pos = [],
      idx = []
    for (let j = 0; j <= PR; j++) {
      // radii from 1 m to 20,000 km, closer together near the eye
      const r = j === 0 ? 0 : 0.001 * Math.pow(2e7, j / PR)
      for (let i = 0; i <= PA; i++) {
        const a = (i / PA) * Math.PI * 2
        pos.push(r * Math.cos(a), 0, r * Math.sin(a))
      }
    }
    for (let j = 0; j < PR; j++)
      for (let i = 0; i < PA; i++) {
        const a = j * (PA + 1) + i,
          b = a + 1,
          c = a + PA + 1,
          d = c + 1
        idx.push(a, c, b, b, c, d)
      }
    patchGeo.setAttribute('position', new Float32BufferAttribute(pos, 3))
    patchGeo.setAttribute('uv', new Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))
    patchGeo.setAttribute('color', new Float32BufferAttribute(new Float32Array(pos.length).fill(1), 3))
    patchGeo.setIndex(idx)
    patchGeo.computeBoundingSphere()
    patchGeo.boundingSphere.radius = 2.1e4
  }
  const patch = new Mesh(patchGeo, ringMat)
  patch.name = 'Saturn rings (near patch)'
  patch.visible = false
  patch.renderOrder = 2
  patch.frustumCulled = false
  group.add(patch)

  // ---- the ring's ice round an eye inside the rings (Drift's ringParticles): boulders 0.2 to 4 m within 300 m ----
  const ICE = lite ? 600 : 1800
  const iceGeo = keep(new IcosahedronGeometry(0.0005, 1))
  iceGeo.setAttribute('color', new Float32BufferAttribute(new Float32Array(iceGeo.attributes.position.count * 3).fill(1), 3))
  const iceMat = keep(new MeshBasicMaterial({ color: '#d9d3c8', vertexColors: true, fog: false, name: 'ring ice' }))
  const ice = new InstancedMesh(iceGeo, iceMat, ICE)
  ice.name = 'Saturn ring ice'
  ice.visible = false
  ice.frustumCulled = false
  // a child of the patch: its instances' offsets stay small (float32), as the patch's vertices do
  patch.add(ice)
  const iceSeed = Array.from({ length: ICE }, (_, i) => [hash(i, 1), hash(i, 2), hash(i, 3), hash(i, 4)])

  // ---- the moons and Titan: spheres lit per vertex; Rhea and Hyperion glow (Drift's fiction) ----
  const bodies = []
  for (const m of SPACE_MOONS) {
    const geo = keep(new SphereGeometry(m.r, lite ? 48 : 96, lite ? 24 : 48))
    if (m.id === 'hyperion') geo.scale(1, 266 / 360, 205 / 360)
    geo.setAttribute('color', new Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3))
    const mesh = new Mesh(geo, keep(unlit({ name: m.name })))
    mesh.name = m.name
    mesh.position.fromArray(m.pos)
    group.add(mesh)
    bodies.push({ mesh, m })
  }
  const titanGeo = keep(new SphereGeometry(TR_KM + 300, 64, 32))
  titanGeo.setAttribute('color', new Float32BufferAttribute(new Float32Array(titanGeo.attributes.position.count * 3).fill(1), 3))
  const titan = new Mesh(titanGeo, keep(unlit({ name: 'Titan (from space)' })))
  titan.name = 'Titan (from space)'
  group.add(titan)
  bodies.push({ mesh: titan, m: { id: 'titan', r: TR_KM + 300, col: [0.86, 0.55, 0.24], glow: 0, titan: true } })

  // per-vertex albedo of a moon (craters as noise, Iapetus's two faces, Enceladus's stripes)
  function moonAlbedo(m, n) {
    const lat = Math.asin(clamp(n[1], -1, 1)),
      lon = Math.atan2(n[2], n[0])
    let k = 0.82 + 0.3 * (fbm2(lon * 6 + m.a * 1e-5, lat * 6) - 0.5)
    if (m.id === 'iapetus') {
      // the leading side (facing its motion round Saturn) as dark as coal
      const rel = sub3(m.pos, SAT_POS)
      const vel = norm3([rel[2], 0, -rel[0]])
      k *= 0.035 + 0.965 * sst(-0.2, 0.35, -dot3(n, vel))
    }
    if (m.id === 'enceladus' && lat < -0.95) k *= 0.85 + 0.15 * Math.sin(lon * 4)
    if (m.titan) return m.col
    return mul3(m.col, k)
  }
  const sunNow = [0, 1, 0]
  /** Bake the sun's light (direction in Drift's frame) into every body's vertex colours. */
  function light(sun) {
    const s = norm3(sun)
    sunNow.splice(0, 3, ...s)
    // Saturn, with the rings' shadow on the globe (Drift's satShade)
    {
      const p = satGeo.attributes.position,
        c = satGeo.attributes.color
      for (let i = 0; i < p.count; i++) {
        const q = [p.getX(i), p.getY(i), p.getZ(i)]
        const n = norm3([q[0], (q[1] * SAT_R * SAT_R) / (SAT_RP * SAT_RP), q[2]])
        let lit = Math.max(0, dot3(n, s))
        if (s[1] * q[1] < 0 && Math.abs(s[1]) > 1e-4) {
          const t = -q[1] / s[1]
          const h = add3(q, mul3(s, t))
          lit *= Math.exp(-ringTau(Math.hypot(h[0], h[2])) * 1.2)
        }
        const v = 0.02 + 1.25 * lit
        c.setXYZ(i, v, v, v)
      }
      c.needsUpdate = true
    }
    // the rings: lit on the sun's side, dimmer seen from the other; Saturn's shadow behind the planet
    const ringLight = (x, z) => {
      const q = [x, 0, z]
      // Saturn's shadow: the ray from the ring point toward the sun meets Saturn's sphere
      const b = dot3(q, s),
        cc = dot3(q, q) - SAT_R * SAT_R
      const shadow = b < 0 && b * b - cc > 0 ? 0.04 : 1
      const v = (0.35 + 0.9 * Math.min(1, Math.abs(s[1]) * 4 + 0.25)) * shadow
      return v
    }
    for (const g of [ringGeo]) {
      const p = g.attributes.position,
        c = g.attributes.color
      for (let i = 0; i < p.count; i++) {
        const v = ringLight(p.getX(i), p.getZ(i))
        c.setXYZ(i, v, v, v)
      }
      c.needsUpdate = true
    }
    for (const { mesh, m } of bodies) {
      const g = mesh.geometry,
        p = g.attributes.position,
        c = g.attributes.color
      for (let i = 0; i < p.count; i++) {
        const n = norm3([p.getX(i), p.getY(i), p.getZ(i)])
        const a = moonAlbedo(m, n)
        // Titan's haze scatters light round the terminator; a glowing moon lights itself
        const d = dot3(n, s)
        const lit = m.titan ? sst(-0.25, 0.6, d) * 1.1 + 0.03 : Math.max(0, d) * 1.15 + 0.015
        const glow = m.glow ? 0.55 : 0
        c.setXYZ(i, a[0] * (lit + glow), a[1] * (lit + glow), a[2] * (lit + glow))
      }
      c.needsUpdate = true
    }
    patchLit = null
  }
  let patchLit = null
  const o = new Object3D()
  /**
   * The eye (Drift's frame, km): the ring patch and the ice follow it when it is within 50 km of the ring plane,
   * inside the rings. Returns the distance (km) from the eye to the nearest surface.
   */
  function near(eye) {
    const rel = sub3(eye, SAT_POS)
    const rr = Math.hypot(rel[0], rel[2])
    const inRings = Math.abs(rel[1]) < 50 && rr > RING_IN && rr < RING_OUT
    patch.visible = inRings
    ice.visible = Math.abs(rel[1]) < 2
    let d = Infinity
    if (inRings) {
      d = Math.max(0.0005, Math.abs(rel[1]))
      // on a 1 km grid, so the ice stays put while the eye moves
      const cx = Math.round(eye[0]),
        cz = Math.round(eye[2])
      patch.position.set(cx, 0, cz)
      const key = cx + ',' + cz + ',' + sunNow.join(',')
      if (patchLit !== key) {
        patchLit = key
        const p = patchGeo.attributes.position,
          uv = patchGeo.attributes.uv,
          c = patchGeo.attributes.color
        for (let i = 0; i < p.count; i++) {
          const x = cx - SAT_POS[0] + p.getX(i),
            z = cz - SAT_POS[2] + p.getZ(i)
          const r = Math.hypot(x, z)
          uv.setXY(i, (r - RING_IN) / (RING_OUT - RING_IN), 0.5)
          const q = [x, 0, z]
          const bb = dot3(q, sunNow),
            cc = dot3(q, q) - SAT_R * SAT_R
          const shadow = bb < 0 && bb * bb - cc > 0 ? 0.04 : 1
          const v = (0.35 + 0.9 * Math.min(1, Math.abs(sunNow[1]) * 4 + 0.25)) * shadow
          c.setXYZ(i, v, v, v)
        }
        uv.needsUpdate = true
        c.needsUpdate = true
        // the ice: boulders scattered round the eye in the ring's thickness (tens of metres)
        const ic = iceGeo.attributes.color
        for (let i = 0; i < ic.count; i++) {
          const n = norm3([iceGeo.attributes.position.getX(i), iceGeo.attributes.position.getY(i), iceGeo.attributes.position.getZ(i)])
          const v = 0.08 + Math.max(0, dot3(n, sunNow)) * 1.1
          ic.setXYZ(i, v, v, v)
        }
        ic.needsUpdate = true
        for (let i = 0; i < ICE; i++) {
          const [a, b2, c2, e] = iceSeed[i]
          const R0 = 1.0 * Math.sqrt(a)
          const ang = b2 * Math.PI * 2
          o.position.set(R0 * Math.cos(ang), (c2 - 0.5) * 0.04, R0 * Math.sin(ang))
          o.rotation.set(a * 6, b2 * 6, c2 * 6)
          o.scale.setScalar(0.4 + 8 * Math.pow(e, 3))
          o.updateMatrix()
          ice.setMatrixAt(i, o.matrix)
        }
        ice.instanceMatrix.needsUpdate = true
      }
    }
    // the nearest surface: Saturn's cloud tops, a moon, Titan's haze top
    d = Math.min(d, len3(rel) - satSurfaceR(Math.asin(clamp(rel[1] / (len3(rel) || 1), -1, 1))))
    for (const { m } of bodies) d = Math.min(d, len3(sub3(eye, m.titan ? [0, 0, 0] : m.pos)) - m.r)
    return Math.max(0.0005, d)
  }
  light([0.6, 0.3, 0.7])
  return {
    group,
    light,
    near,
    dispose() {
      for (const d of disposables) d.dispose?.()
    },
  }
}

/** The matrix that takes Drift's frame (km) into the scene: columns X, Y, Z (unit vectors in the scene), centre, scale. */
export function driftToScene(X, Y, Z, centre, unitsPerKm) {
  const k = unitsPerKm
  return new Matrix4().set(X[0] * k, Y[0] * k, Z[0] * k, centre[0], X[1] * k, Y[1] * k, Z[1] * k, centre[1], X[2] * k, Y[2] * k, Z[2] * k, centre[2], 0, 0, 0, 1)
}

export const SPACE_COLOR = new Color('#000000')
