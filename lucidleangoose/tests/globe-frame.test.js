// One globe frame for any body (docs/globe-frame-20261214.md): body-fixed
// round trips for Earth and Titan, the vertical floating origin, float32
// screen error at 400 km altitude and at the antipode of the frame origin,
// the curved sea, the shader height formula, the globe terrain cover, the
// globe camera and the globe glide of go_to. The GPU path is emulated with
// Math.fround after every multiply and add, as in floating-origin.test.js.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Matrix4, PerspectiveCamera, Vector3, WebGPUCoordinateSystem } from 'three'
import { BODIES, bodyFixed, fromBodyFixed } from '../src/engine/crs.js'
import {
  DOCKLANDS,
  ecefToGeodetic,
  enuFrame,
  geodeticToEcef,
  globeFrame,
  horizonDistance,
  localFrame,
  seaSurfaceY,
} from '../src/engine/geo-frame.js'
import { bodyHeight, bodyUniform, floatingOrigin, rebaseMatrix, relativeViewProjection } from '../src/engine/floating-origin.js'
import { reverseDepth } from '../src/engine/depth.js'
import { globeData } from '../src/engine/gpu-ocean.js'
import { createTerrain } from '../src/engine/terrain.js'
import { tileBounds, worldBaseSource } from '../src/engine/terrain-dem.js'
import { reliefSampler } from '../src/engine/world-relief.js'
import { GLOBE_FROM, globeCamera, globePlanes, groundNear } from '../src/engine/globe-camera.js'
import { globePath } from '../src/engine/webmcp-world.js'

const SCALE = 0.1
const frame = localFrame(DOCKLANDS)
const globe = globeFrame(frame, { scale: SCALE })

test('Body-fixed round trips: Earth (WGS 84) and Titan (IAU 2015 sphere), street to 20,000 km', () => {
  let worst = { earth: 0, titan: 0 }
  for (const body of [BODIES.earth, BODIES.titan])
    for (const lat of [-89.9, -51.5, -10, 0, 0.3, 33.9, 51.5049, 89.99])
      for (const lon of [-179.9, -90, -0.0195, 0, 45, 151.2, 180])
        for (const h of [-400, 0, 45.4, 8848, 400e3, 2e7]) {
          const p = geodeticToEcef(lon, lat, h, body)
          const [lo, la, hh] = ecefToGeodetic(p, body)
          const back = geodeticToEcef(lo, la, hh, body)
          const err = Math.hypot(back[0] - p[0], back[1] - p[1], back[2] - p[2])
          worst[body.id] = Math.max(worst[body.id], err)
          assert.ok(Math.abs(hh - h) < 1e-3, `${body.id} h ${hh} vs ${h}`)
          if (Math.abs(lat) < 89.95) assert.ok(Math.abs(la - lat) < 1e-9, `${body.id} lat ${la} vs ${lat}`)
        }
  console.log(`# round trip, largest position error: Earth ${worst.earth.toExponential(2)} m, Titan ${worst.titan.toExponential(2)} m`)
  assert.ok(worst.earth < 1e-3 && worst.titan < 1e-3)
  // The same numbers as crs.js bodyFixed (the agent tools' conversion) on both bodies.
  for (const body of [BODIES.earth, BODIES.titan]) {
    const a = geodeticToEcef(167.7, -10.3, 1200, body),
      b = bodyFixed(167.7, -10.3, 1200, body)
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-6)
    const g = fromBodyFixed(a, body)
    assert.ok(Math.abs(g.lat + 10.3) < 1e-9 && Math.abs(g.h - 1200) < 1e-6)
  }
  // Titan is a sphere: the radius at any point is a + h.
  const t = geodeticToEcef(30, 60, 500, BODIES.titan)
  assert.ok(Math.abs(Math.hypot(...t) - 2575500) < 1e-6)
})

test('Local frames on any body: ENU at a Titan site and the Docklands frame round-trip; globe up is +y at the origin', () => {
  const huygens = enuFrame(167.7, -10.3, 0, BODIES.titan)
  assert.equal(huygens.body.id, 'titan')
  const o = huygens.toLocal(167.7, -10.3, 0)
  assert.ok(Math.hypot(...o) < 1e-6)
  for (const [lon, lat, h] of [
    [167.71, -10.29, 30],
    [-12.5, 45, 1e6],
    [-12.3, 10.3, 0],
  ]) {
    const [lo, la, hh] = huygens.toGeodetic(huygens.toLocal(lon, lat, h))
    assert.ok(Math.abs(lo - lon) < 1e-9 && Math.abs(la - lat) < 1e-9 && Math.abs(hh - h) < 1e-4)
  }
  // 1 km north of the site on Titan is 1 km of -z (local z south) and curves down by d^2 / 2R.
  const d = 1000,
    north = huygens.toLocal(167.7, -10.3 + (d / 2575000) * (180 / Math.PI), 0)
  assert.ok(Math.abs(north[2] + d) < 1e-3, `${north}`)
  assert.ok(Math.abs(north[1] + (d * d) / (2 * 2575000)) < 1e-4, `${north}`)
  const tg = globeFrame(huygens)
  assert.ok(Math.abs(tg.centre[1] + 2575000) < 1e-6 && Math.abs(tg.radius - 2575000) < 1e-6)
  // Earth, Docklands: up at the origin is the frame's y, the antipode's is -y.
  const up = globe.upAt([0, 0, 0])
  assert.ok(up[1] > 1 - 1e-12)
  const anti = globe.point(DOCKLANDS.origin.lon + 180, -DOCKLANDS.origin.lat, 0)
  assert.ok(globe.upAt(anti)[1] < -0.999, `${globe.upAt(anti)}`)
  assert.ok(anti[1] < -12.6e6, `antipode y ${anti[1]}`)
  // Altitude: the frame zero at the origin, the ellipsoid height less 45.448 m elsewhere.
  assert.ok(Math.abs(globe.altitude([0, 120, 0]) - 120) < 1e-6)
  assert.ok(Math.abs(globe.altitude(globe.point(151.2, -33.86, 400e3)) - 400e3) < 1e-6)
})

test('Floating origin moves in 3D with vertical: true (street to orbit), and refuses a cell that could oscillate', () => {
  assert.throws(() => floatingOrigin({ vertical: true, threshold: 1024, cell: 1200 }), RangeError)
  const origin = floatingOrigin({ vertical: true })
  const eye = new Vector3(3, 0.4, -2)
  origin.update(eye)
  assert.deepEqual(origin.origin.toArray(), [0, 0, 0])
  let worst = 0
  // Straight up from Canary Wharf to 20,000 km (2e6 world units), then down to the antipode's street.
  const path = []
  for (let k = 0; k <= 400; k++) path.push([0, 2e6 * Math.sin((Math.PI * k) / 400) ** 2, 0])
  const anti = globe.point(DOCKLANDS.origin.lon + 180, -DOCKLANDS.origin.lat, 2).map((v) => v * SCALE)
  for (let k = 0; k <= 400; k++) {
    const u = k / 400
    path.push([anti[0] * u, 2e6 * (1 - u) + anti[1] * u, anti[2] * u])
  }
  for (const p of path) {
    eye.fromArray(p)
    origin.update(eye)
    worst = Math.max(worst, origin.offset(eye))
  }
  assert.ok(worst <= 1024, `eye ${worst} units from the origin`)
  assert.ok(origin.recentres > 100)
  assert.ok(Math.abs(origin.origin.y - anti[1]) < 512, 'the origin went down with the eye')
  // A horizontal origin (the default) keeps y = 0.
  const flat = floatingOrigin()
  flat.update(new Vector3(0, 2e6, 0))
  assert.equal(flat.origin.y, 0)
})

// ---------- float32 screen error
const f = Math.fround
const f32 = (m) => (m.elements ?? m).map(f)
function mul(m, v) {
  const out = [0, 0, 0, 0]
  for (let r = 0; r < 4; r++) {
    let s = 0
    for (let k = 0; k < 4; k++) s = f(s + f(m[k * 4 + r] * v[k]))
    out[r] = s
  }
  return out
}
const W = 1000,
  H = 625
const pixel = (c) => [((c[0] / c[3]) * 0.5 + 0.5) * W, ((c[1] / c[3]) * 0.5 + 0.5) * H]

// A camera at lon, lat and `alt` metres, looking at the ground `look` metres ahead
// (north), over a patch of ground there. World units 0.1 m as #moglob. The
// patch matrix is a translation to its centre (doubles, as three.js keeps it);
// its vertices are float32 offsets of up to `size` metres. The eye moves in
// 200 small steps. Returns the largest screen error (px) of the absolute
// float32 path and of the 3D floating origin, against doubles.
function screenError({ lon, lat, alt, look, size, step }) {
  const origin = floatingOrigin({ vertical: true })
  const camera = new PerspectiveCamera(45, W / H, 0.05, 1e8)
  camera.coordinateSystem = WebGPUCoordinateSystem
  const ground = globe.point(lon, lat + look / 111000, 0).map((v) => v * SCALE)
  const t = globe.tangentAt(lon, lat)
  const tile = new Matrix4().makeTranslation(...ground)
  let absolute = 0,
    floating = 0,
    depthOrder = true
  for (let i = 0; i < 200; i++) {
    const e = globe.point(lon, lat, alt).map((v, k) => v * SCALE + t.east[k] * i * step * SCALE)
    camera.position.fromArray(e)
    camera.up.fromArray(t.up)
    camera.lookAt(...ground)
    camera.near = Math.max(0.05, (alt / 500) * SCALE)
    camera.far = 1e8
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    origin.update(camera.position)
    const vp = new Matrix4().multiplyMatrices(reverseDepth(camera.projectionMatrix.clone()), camera.matrixWorldInverse)
    const exact = new Matrix4().multiplyMatrices(vp, tile).elements
    const oldVP = f32(vp),
      oldModel = f32(tile)
    const newVP = f32(relativeViewProjection(vp, origin.origin)),
      newModel = f32(rebaseMatrix(tile, origin.origin))
    for (let j = 0; j < 10; j++) {
      const p = [f((j - 5) * size * 0.1 * SCALE), f((j % 3) * 0.3), f(-(j % 4) * size * 0.07 * SCALE), 1]
      const ref = pixel([0, 1, 2, 3].map((r) => exact[r] * p[0] + exact[4 + r] * p[1] + exact[8 + r] * p[2] + exact[12 + r]))
      const a = pixel(mul(oldVP, mul(oldModel, p)))
      const b = mul(newVP, mul(newModel, p))
      const bp = pixel(b)
      absolute = Math.max(absolute, Math.hypot(a[0] - ref[0], a[1] - ref[1]))
      floating = Math.max(floating, Math.hypot(bp[0] - ref[0], bp[1] - ref[1]))
      // Reversed-Z float depth: a point 0.5 m further along the view ray stays behind.
      const q = [p[0], p[1], p[2], 1]
      const dir = new Vector3(...ground).add(new Vector3(p[0], p[1], p[2])).sub(camera.position).normalize()
      const q2 = [f(p[0] + dir.x * 0.05), f(p[1] + dir.y * 0.05), f(p[2] + dir.z * 0.05), 1]
      const c1 = mul(newVP, mul(newModel, q)),
        c2 = mul(newVP, mul(newModel, q2))
      if (!(f(c1[2] / c1[3]) > f(c2[2] / c2[3]))) depthOrder = false
    }
  }
  return { absolute, floating, depthOrder, recentres: origin.recentres }
}

const anti = { lon: DOCKLANDS.origin.lon + 180, lat: -DOCKLANDS.origin.lat }
for (const [name, opts, limit] of [
  ['400 km above Canary Wharf', { lon: -0.0195, lat: 51.5049, alt: 400e3, look: 50e3, size: 20000, step: 70 }, 0.05],
  ['400 km above the antipode', { ...anti, alt: 400e3, look: 50e3, size: 20000, step: 70 }, 0.05],
  ['street level at the antipode', { ...anti, alt: 2, look: 12, size: 10, step: 0.0137 }, 0.05],
]) {
  test(`float32 screen error, ${name}: under ${limit} px with the 3D floating origin`, () => {
    const r = screenError(opts)
    console.log(`# ${name}: absolute ${r.absolute.toFixed(3)} px, 3D floating origin ${r.floating.toFixed(5)} px, depth order ${r.depthOrder}`)
    assert.ok(r.floating < limit, `${r.floating} px`)
    assert.ok(r.depthOrder, 'depth order of points 0.5 m apart')
    // At the antipode the absolute path is unusable (1.27e6 units from the frame origin).
    if (name.startsWith('street')) assert.ok(r.absolute > 5, `absolute ${r.absolute} px`)
  })
}

test('Curved sea: the water surface follows the ellipsoid at the frame zero to 2 cm over its extent', () => {
  let worst = 0
  // The water grid: +-650 world units (6.5 km) in #moglob. Compare with the ellipsoid at the frame zero (ODN at the origin).
  for (let x = -6500; x <= 6500; x += 650)
    for (let z = -6500; z <= 6500; z += 650) {
      const [lon, lat] = frame.toGeodetic([x, 0, z])
      // The frame point on the surface h = h0 under (x, z): iterate y.
      let y = 0
      for (let k = 0; k < 5; k++) {
        const g = frame.toGeodetic([x, y, z])
        y -= g[2] - DOCKLANDS.origin.h
      }
      worst = Math.max(worst, Math.abs(globe.seaY(x, z) - y))
      void lon, lat
    }
  console.log(`# curved sea vs ellipsoid within 6.5 km: ${(worst * 100).toFixed(2)} cm; drop at 9.2 km corner ${(-globe.seaY(6500, 6500)).toFixed(2)} m`)
  assert.ok(worst < 0.02, `${worst} m`)
  assert.ok(-globe.seaY(6500, 6500) > 6.5)
  // The shader's float32 version (gpu-ocean.js waterVert) in world units.
  const data = new Float32Array(96)
  globeData(globe, new Vector3(0, 0.17, 0), data)
  const R = data[80]
  assert.ok(Math.abs(R - globe.radius * SCALE) < 0.1)
  const p = [f(650), f(-650)]
  const d2 = f(f(p[0] * p[0]) + f(p[1] * p[1]))
  const y32 = f(-d2 / f(R + f(Math.sqrt(f(Math.max(0, f(f(R * R) - d2)))))))
  assert.ok(Math.abs(y32 / SCALE - globe.seaY(6500, -6500)) < 0.01, `${y32 / SCALE} vs ${globe.seaY(6500, -6500)}`)
  // Space: 0 on the ground, 1 in orbit; the sky rotation is the identity at the origin.
  assert.equal(data[83], 0)
  assert.ok(Math.abs(data[89] - 1) < 1e-6)
  globeData(globe, new Vector3(0, 400e3 * SCALE, 0), data)
  assert.equal(data[83], 1)
  // Over Sydney the sky cube's up turns to Sydney's up.
  const syd = globe.point(151.2, -33.86, 100).map((v) => v * SCALE)
  globeData(globe, new Vector3(...syd), data)
  const up = globe.upAt(syd.map((v) => v / SCALE))
  const yRow = [data[88], data[89], data[90]]
  assert.ok(Math.abs(yRow[0] * up[0] + yRow[1] * up[1] + yRow[2] * up[2] - 1) < 1e-6)
})

test('Shader height (bodyUniform): exact under the eye, metres across the view, float32 safe at the antipode', () => {
  for (const [lon, lat, alt] of [
    [-0.0195, 51.5049, 1.7],
    [-0.0195, 51.5049, 400e3],
    [anti.lon, anti.lat, 2],
    [151.2, -33.86, 2e7],
  ]) {
    const eyeM = globe.point(lon, lat, alt)
    const eye = new Vector3(...eyeM.map((v) => v * SCALE))
    const origin = floatingOrigin({ vertical: true })
    origin.update(eye)
    const u = bodyUniform(globe, eye, origin.origin)
    const rel = (pm) => pm.map((v, i) => v * SCALE - origin.origin.getComponent(i))
    // Under the eye: exact (to float rounding).
    const hEye = bodyHeight(u, rel(eyeM)) / SCALE
    // (The Docklands frame carries the National Grid scale, 0.99967 across: frame metres off the vertical
    // are 0.033 % short, so a sphere in frame metres is good to 5e-4 of the height far from London.)
    assert.ok(Math.abs(hEye - alt) < Math.max(1e-3, 5e-4 * alt), `${lon},${lat},${alt}: ${hEye}`)
    // 20 km away on the ground: within 30 m of the true altitude (the osculating sphere).
    const g = globe.point(lon + 0.15, lat + 0.1, 120)
    const h = bodyHeight(u, rel(g)) / SCALE
    assert.ok(Math.abs(h - 120) < 30, `${lon},${lat}: ${h} vs 120`)
  }
  // float32 version at the antipode's street: a point 30 m up is 30 m up to 2 cm.
  const eyeM = globe.point(anti.lon, anti.lat, 2)
  const eye = new Vector3(...eyeM.map((v) => v * SCALE))
  const origin = floatingOrigin({ vertical: true })
  origin.update(eye)
  const u = Array.from(bodyUniform(globe, eye, origin.origin)).map(f)
  const pm = globe.point(anti.lon + 0.0003, anti.lat, 30).map((v, i) => f(v * SCALE - origin.origin.getComponent(i)))
  const d = [f(pm[0] - u[0]), f(pm[1] - u[1]), f(pm[2] - u[2])]
  const k = f(f(f(d[0] * u[4]) + f(d[1] * u[5])) + f(d[2] * u[6]))
  const R = u[3]
  const dd = f(f(f(d[0] * d[0]) + f(d[1] * d[1])) + f(d[2] * d[2]))
  const len = f(Math.hypot(f(d[0] + f(u[4] * R)), f(d[1] + f(u[5] * R)), f(d[2] + f(u[6] * R))))
  const h32 = f(f(dd + f(f(2 * R) * k)) / f(len + R)) / SCALE
  assert.ok(Math.abs(h32 - 30) < 0.02, `float32 height ${h32}`)
  // No globe: the absolute y.
  const flat = bodyUniform(null, eye, new Vector3(0, 512, 0))
  assert.equal(bodyHeight(flat, [0, 3, 0]), 515)
})

// A synthetic world base with data only near London (levels 7-12), as the real one.
function syntheticSource() {
  const tiles = {}
  for (const L of [7, 8, 9, 10, 11, 12]) {
    const s = 180 / 2 ** L,
      a = []
    const x0 = Math.floor((-0.4 + 180) / s),
      x1 = Math.floor((0.4 + 180) / s)
    const y0 = Math.floor((90 - 51.75) / s),
      y1 = Math.floor((90 - 51.25) / s)
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) a.push(x, y)
    tiles[L] = a
  }
  const readTile = async (L, x, y) => {
    const [w, , , n] = tileBounds(L, x, y),
      d = 180 / 2 ** L / 32
    const h = new Int16Array(35 * 35)
    for (let j = 0; j < 35; j++)
      for (let i = 0; i < 35; i++) h[j * 35 + i] = Math.round(10 + 5 * Math.sin((w + (i - 1) * d) * 300) + 3 * Math.cos((n - (j - 1) * d) * 400))
    return h
  }
  return worldBaseSource({ manifest: { dem: { tiles } }, readTile })
}
const K = 800 / (2 * Math.tan((22.5 * Math.PI) / 180))
async function settle(terrain, eye, frames = 40) {
  for (let i = 0; i < frames; i++) {
    terrain.update(eye, K)
    await new Promise((r) => setTimeout(r, 0))
  }
  return terrain.update(eye, K)
}

test('Globe terrain: one pyramid from orbit to the street; the same street cover as without the globe', async () => {
  const relief = reliefSampler(new Uint8Array(readFileSync(new URL('../public/terrain/world-relief-1024x512.bin', import.meta.url))))
  const hole = { x0: -3000, x1: 2350, z0: -2000, z1: 2700, y: -2, ground: 3.8, band: 2000 }
  const make = (globeOn) =>
    createTerrain({ frame, source: syntheticSource(), maxSSE: 3, maxVertices: 2e6, globe: globeOn, fallback: relief, hole })
  // 20,000 km over Canary Wharf: the visible side of the Earth, coarse, nothing behind it.
  const t1 = make(true)
  const high = await settle(t1, globe.point(-0.0195, 51.5049, 2e7))
  const levels = high.map((n) => n.L)
  console.log(`# 20,000 km: ${high.length} patches, levels ${Math.min(...levels)}-${Math.max(...levels)}, ${t1.stats.vertices} vertices, reach ${(t1.stats.reach / 1e3).toFixed(0)} km`)
  assert.ok(high.length >= 8 && high.length <= 40, `${high.length} patches`)
  assert.ok(Math.max(...levels) <= 3)
  // Every drawn patch faces the eye's side: its centre is above the eye's horizon plane (within its size).
  const E = globe.point(-0.0195, 51.5049, 2e7)
  for (const n of high) {
    const d = Math.hypot(E[0] - n.C[0], E[1] - n.C[1], E[2] - n.C[2]) - n.r
    assert.ok(d < horizonDistance(2e7, 6371e3) + horizonDistance(9000, 6371e3))
  }
  // 400 km: finer near the nadir.
  const mid = await settle(t1, globe.point(-0.0195, 51.5049, 400e3))
  const ml = mid.map((n) => n.L)
  console.log(`# 400 km: ${mid.length} patches, levels ${Math.min(...ml)}-${Math.max(...ml)}, ${t1.stats.vertices} vertices resident`)
  assert.ok(Math.max(...ml) >= 4)
  // Street level near the extract: the drawn set equals the non-globe terrain's (levels 7 and finer, same patches).
  const eye = frame.toLocal(0.05, 51.52, 120)
  const street = await settle(t1, eye)
  const t0 = make(false)
  const old = await settle(t0, eye)
  const keys = (a) => a.map((n) => n.k).sort()
  console.log(`# street: globe ${street.length} patches, old ${old.length}`)
  assert.deepEqual(keys(street), keys(old))
  // The antipode is drawn at y about -12,700 km, never pulled into the London hole.
  const t2 = make(true)
  const antiEye = globe.point(anti.lon, anti.lat, 5000)
  const there = await settle(t2, antiEye)
  assert.ok(there.length > 0)
  for (const n of there) assert.ok(n.mesh.geometry.attributes.position.count > 0 && n.mesh.position.y < -12e6)
  t0.dispose()
  t1.dispose()
  t2.dispose()
})

test('Globe camera: near, far and fog grow with altitude; up follows the orbit target; street views unchanged', () => {
  const below = globePlanes(1000, 6371e3, SCALE, { near: 0.5, far: 9000 })
  assert.deepEqual(below, { near: 0.5, far: 9000 })
  const orbit = globePlanes(400e3, 6371e3, SCALE, { near: 0.5, far: 9000 })
  assert.ok(orbit.far / SCALE > horizonDistance(400e3, 6371e3), `${orbit.far}`)
  assert.ok(orbit.near / orbit.far > 1e-6)
  const camera = new PerspectiveCamera(45, 1.6, 0.5, 9000)
  const fog = { near: 260, far: 3200 }
  const cam = globeCamera(globe, { fog })
  const controls = { target: new Vector3(0, 0.4, 0), _quat: null }
  camera.position.set(-42, 26, 52)
  cam.update(camera, controls)
  assert.equal(camera.near, 0.5)
  assert.equal(camera.far, 9000)
  assert.equal(fog.far, 3200)
  assert.ok(camera.up.y > 1 - 1e-9)
  // Orbit over Sydney: up is Sydney's up; planes and fog follow the altitude.
  const syd = globe.point(151.2, -33.86, 0).map((v) => v * SCALE)
  const sup = globe.upAt(syd.map((v) => v / SCALE))
  controls.target.fromArray(syd)
  camera.position.fromArray(syd.map((v, i) => v + sup[i] * 400e3 * SCALE))
  const s = cam.update(camera, controls)
  // 400 km of frame metres along Sydney's up: true metres differ by the grid scale (under 0.033 %).
  assert.ok(Math.abs(s.alt - 400e3) < 140, `${s.alt}`)
  assert.ok(camera.up.dot(new Vector3(...sup)) > 1 - 1e-9)
  assert.ok(camera.far > 2e5 && Math.abs(fog.far - (3200 * s.alt) / GLOBE_FROM) < 1e-6)
  // Back down: the view's own planes and fog again.
  controls.target.set(0, 0.4, 0)
  camera.position.set(-42, 26, 52)
  cam.update(camera, controls)
  assert.equal(camera.near, 0.5)
  assert.equal(camera.far, 9000)
  assert.equal(fog.far, 3200)
})

test('Globe camera near the ground: the cab rank deep link keeps the near pavement (sky band fault, 2026-12-15)', () => {
  // #moglob?lon=-0.019554&lat=51.504543&range=15&heading=37&pitch=9: the eye 2.4 m over the
  // quay (3.98 m), 15 m from the target. The view's near of 0.5 units (5 m) clipped the pavement
  // in the lower part of a phone screen, and the water plane under the quay showed through.
  assert.equal(groundNear(0.5, Infinity, SCALE), 0.5)
  assert.equal(groundNear(0.5, 2000, SCALE), 0.5)
  assert.equal(groundNear(0.5, 0.01, SCALE), 0.01)
  const camera = new PerspectiveCamera(70, 390 / 760, 0.5, 800)
  const cam = globeCamera(globe)
  const controls = { target: new Vector3(-0.24, 0.398, 4.0), _quat: null }
  camera.position.set(-1.139, 0.6346, 5.2116)
  const s = cam.update(camera, controls)
  const above = (s.alt - s.targetAlt) * SCALE
  assert.ok(above > 0.2 && above < 0.3, `${above}`)
  assert.ok(camera.near <= 0.25 * above + 1e-9, `${camera.near}`)
  // The lowest screen row (pitch 9 degrees down, half the vertical field below it) meets the
  // quay beyond the near plane: view depth = height / tan(angle) along the view axis.
  const angle = ((9 + 35) * Math.PI) / 180
  const depth = (above / Math.sin(angle)) * Math.cos((35 * Math.PI) / 180)
  assert.ok(depth > 2 * camera.near, `${depth} ${camera.near}`)
  // Aerial and orbit views keep the view's own near.
  camera.position.set(-42, 26, 52)
  controls.target.set(0, 0.4, 0)
  cam.update(camera, controls)
  assert.equal(camera.near, 0.5)
})

test('go_to glide on the globe: London to Sydney over the body, ends exactly at the poses', () => {
  const T0 = globe.point(-0.0195, 51.5049, 4).map((v) => v * SCALE)
  const E0 = T0.map((v, i) => v + [0, 300, 200][i])
  const T1 = globe.point(151.2, -33.86, 4).map((v) => v * SCALE)
  const up = globe.upAt(T1.map((v) => v / SCALE))
  const E1 = T1.map((v, i) => v + up[i] * 2e4)
  const path = globePath(globe, E0, T0, E1, T1)
  assert.ok(path)
  const close = (a, b, tol) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < tol, `${a} vs ${b}`)
  close(path(0)[0], E0, 1e-6)
  close(path(0)[1], T0, 1e-6)
  close(path(1)[0], E1, 1e-6)
  close(path(1)[1], T1, 1e-6)
  let lowest = Infinity
  for (let k = 1; k < 100; k++) {
    const [e, t] = path(k / 100)
    lowest = Math.min(lowest, globe.altitude(e.map((v) => v / SCALE)))
    assert.ok(Math.abs(globe.altitude(t.map((v) => v / SCALE)) - 4) < 100)
  }
  const top = globe.altitude(path(0.5)[0].map((v) => v / SCALE))
  console.log(`# London to Sydney glide: lowest eye ${lowest.toFixed(0)} m, eye at mid-flight ${(top / 1e3).toFixed(0)} km`)
  assert.ok(lowest > 100, `eye went down to ${lowest} m`)
  assert.ok(top > 5e6)
  // A short glide stays a straight line (null path).
  assert.equal(globePath(globe, E0, T0, E0.map((v) => v + 10), T0.map((v) => v + 10)), null)
})
