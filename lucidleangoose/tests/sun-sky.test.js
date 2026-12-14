// The sun, sky and light of a globe world for any place and instant
// (docs/sun-sky-20261214.md): the subsolar point against Astronomy Engine,
// the sun in body-fixed axes and in the Docklands frame against
// solarPosition, Sydney at local noon lit and London at midnight dark, the
// look mode turned to the up under the eye, the sky uniform and the fog that
// the globe camera keeps scaling after a look change.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Fog, PerspectiveCamera, Vector3 } from 'three'
import { DOCKLANDS, enuBasis, globeFrame, localFrame } from '../src/engine/geo-frame.js'
import { solarPosition, subsolarPoint, sunDirectionEcef } from '../src/engine/time-systems.js'
import { NIGHT_AMBIENT, NIGHT_SIN, globeSky, lookOf, sunInFrame, sunLight, turnToUp } from '../src/engine/sun-sky.js'
import { globeData } from '../src/engine/gpu-ocean.js'
import { globeCamera } from '../src/engine/globe-camera.js'

const SCALE = 0.1
const frame = localFrame(DOCKLANDS)
const globe = globeFrame(frame, { scale: SCALE })
const D2R = Math.PI / 180
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, what + ': ' + a + ' vs ' + b)
const SYDNEY = { lon: 151.2093, lat: -33.8688 }
const LONDON = { lon: -0.0195, lat: 51.5049 }
// London's day and night looks, as london.js has them (sky colours, light, ambient).
const DAY = { sun: [0.77, 0.43, -0.67], light: 2.05, top: [0.12, 0.28, 0.502], middle: [0.278, 0.547, 0.816], horizon: [0.844, 0.855, 0.868] }
const NIGHT = { ...DAY, night: true, sun: [0.77, -0.34, -0.67], light: 0.035, ambient: 0.072, top: [0.054, 0.064, 0.095], middle: [0.128, 0.15, 0.198], horizon: [0.189, 0.196, 0.224] }
const eyeAt = (lon, lat, alt) => new Vector3(...globe.point(lon, lat, alt).map((v) => v * SCALE))

test('Subsolar point: Astronomy Engine values within 0.01 degree', () => {
  // Astronomy Engine 2.x (londat cwplans/docklands/vendor/astronomy.browser.min.js): Equator(Sun, of date,
  // aberration) at 0 N 0 E; subsolar lon = RA - GAST. Computed 2026-12-14.
  const cases = [
    ['2026-06-21T12:00:00Z', 0.4539, 23.4389],
    ['2026-12-14T12:00:00Z', -1.3394, -23.2264],
    ['2026-03-20T14:46:00Z', -39.6507, 0.0002],
    ['2026-12-14T01:50:00Z', 151.1114, -23.1995],
    ['2000-01-01T00:00:00Z', -179.2384, -23.0704],
  ]
  let worst = 0
  for (const [t, lon, lat] of cases) {
    const s = subsolarPoint(Date.parse(t))
    worst = Math.max(worst, Math.abs(s.lon - lon), Math.abs(s.lat - lat))
    // The sun is at the zenith there by solarPosition too.
    near(solarPosition(Date.parse(t), s.lon, s.lat).elevation_deg, 90, 1e-3, t + ' zenith')
  }
  console.log(`# subsolar point vs Astronomy Engine: at most ${worst.toFixed(4)} degree`)
  assert.ok(worst < 0.01)
})

test('The sun in ECEF and in the Docklands frame gives solarPosition elevations anywhere', () => {
  let worstEcef = 0,
    worstFrame = 0
  let seed = 7
  const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32)
  for (let i = 0; i < 200; i++) {
    const ms = Date.UTC(2020, 0, 1) + rnd() * 12 * 365 * 864e5
    const lon = rnd() * 360 - 180,
      lat = Math.asin(rnd() * 2 - 1) / D2R
    const want = solarPosition(ms, lon, lat).elevation_deg
    const s = sunDirectionEcef(ms)
    const eUp = enuBasis(lon, lat).up
    worstEcef = Math.max(worstEcef, Math.abs(Math.asin(dot(s, eUp)) / D2R - want))
    const f = sunInFrame(frame, ms)
    const fUp = globe.tangentAt(lon, lat).up
    worstFrame = Math.max(worstFrame, Math.abs(Math.asin(Math.max(-1, Math.min(1, dot(f, fUp)))) / D2R - want))
  }
  console.log(`# sun elevation from the ECEF sun ${worstEcef.toExponential(1)} deg, from the frame sun ${worstFrame.toFixed(4)} deg (200 places and instants)`)
  assert.ok(worstEcef < 1e-6)
  // The frame's National Grid scale (0.99983 in x and z) bends directions by at most about 0.005 degree.
  assert.ok(worstFrame < 0.01)
})

test('Sydney at local noon is lit; London at midnight is dark; the antipode follows its own sun', () => {
  // 2026-12-14 12:50 AEDT (UTC+11) is about Sydney's solar noon.
  const noon = Date.parse('2026-12-14T01:50:00Z')
  const syd = globeSky({ globe, eye: eyeAt(SYDNEY.lon, SYDNEY.lat, 400e3), target: eyeAt(SYDNEY.lon, SYDNEY.lat, 0), instant: noon, preset: NIGHT, day: DAY, night: NIGHT })
  assert.equal(syd.mode, 'instant')
  const elev = Math.asin(syd.sunUp) / D2R
  near(elev, solarPosition(noon, SYDNEY.lon, SYDNEY.lat).elevation_deg, 0.05, 'sun under the eye over Sydney')
  assert.ok(elev > 75, 'Sydney noon sun ' + elev)
  assert.equal(sunLight(syd.targetSunUp).key, 1)
  assert.equal(sunLight(syd.targetSunUp).ambient, 1)
  assert.equal(lookOf(syd.targetSunUp, 'night'), 'day')
  // Day light values even though the look was night when set_time was called at London.
  assert.equal(syd.light, DAY.light)
  // London at the same instant (01:50 GMT): night.
  const ldn = globeSky({ globe, eye: eyeAt(LONDON.lon, LONDON.lat, 2), instant: noon, preset: DAY, day: DAY, night: NIGHT })
  assert.ok(ldn.sunUp < NIGHT_SIN)
  assert.equal(lookOf(ldn.sunUp, 'day'), 'night')
  // London at midnight: no direct light, the night's ambient only.
  const midnight = Date.parse('2026-12-14T00:00:00Z')
  const dark = globeSky({ globe, eye: eyeAt(LONDON.lon, LONDON.lat, 2), instant: midnight, preset: DAY, day: DAY, night: NIGHT })
  const l = sunLight(dark.sunUp)
  console.log(`# London midnight: sun ${(Math.asin(dark.sunUp) / D2R).toFixed(2)} deg, key ${l.key}, ambient ${l.ambient}; Sydney noon from 400 km: sun ${elev.toFixed(2)} deg`)
  assert.equal(l.key, 0)
  assert.equal(l.ambient, NIGHT_AMBIENT)
  // The antipode of Canary Wharf at London's midnight is near its noon: lit.
  const anti = globeSky({ globe, eye: eyeAt(179.9805, -51.5049, 20e3), instant: midnight, preset: DAY, day: DAY, night: NIGHT })
  assert.ok(Math.asin(anti.sunUp) / D2R > 50)
  // The cube's colours are the frame origin's look (London: night), in 1/16 steps.
  assert.deepEqual(dark.cube.top.map((v) => Math.round(v * 1e3)), NIGHT.top.map((v) => Math.round(v * 1e3)))
  // The sun is one direction in the frame for one instant: the same from Sydney and London.
  assert.deepEqual(syd.sun, ldn.sun)
})

test('Light weights: direct light from 4 degrees to -2, sky light from 3 to -12', () => {
  const at = (deg) => sunLight(Math.sin(deg * D2R))
  assert.equal(at(10).key, 1)
  assert.equal(at(-3).key, 0)
  assert.ok(at(1).key > 0.3 && at(1).key < 0.9)
  assert.equal(at(5).ambient, 1)
  assert.equal(at(-15).ambient, NIGHT_AMBIENT)
  assert.ok(at(-6).ambient > NIGHT_AMBIENT && at(-6).ambient < 0.6)
  // Hysteresis of the look: 0.5 degree each side of -6.
  assert.equal(lookOf(Math.sin(-6.2 * D2R), 'day'), 'day')
  assert.equal(lookOf(Math.sin(-6.7 * D2R), 'day'), 'night')
  assert.equal(lookOf(Math.sin(-5.8 * D2R), 'night'), 'night')
  assert.equal(lookOf(Math.sin(-5.3 * D2R), 'night'), 'day')
})

test('Look mode: the look\'s sun is turned to the up under the eye, so day is day at any place', () => {
  const preset = DAY
  const s0 = Math.hypot(...preset.sun)
  for (const [lon, lat, alt] of [
    [LONDON.lon, LONDON.lat, 2],
    [SYDNEY.lon, SYDNEY.lat, 400e3],
    [179.9805, -51.5049, 20e3],
    [-0.0195, -89.9, 1e6],
  ]) {
    const sky = globeSky({ globe, eye: eyeAt(lon, lat, alt), preset })
    assert.equal(sky.mode, 'look')
    near(sky.sunUp, preset.sun[1] / s0, 1e-6, 'look sun elevation at ' + lon + ', ' + lat)
    assert.equal(sky.cube, null)
  }
  // turnToUp is the rotation globeData gives the sky cube: the cube's y row is the up.
  const up = globe.upAt(globe.point(SYDNEY.lon, SYDNEY.lat, 100))
  const data = new Float32Array(128)
  globeData(globe, eyeAt(SYDNEY.lon, SYDNEY.lat, 100), data)
  const t = turnToUp([0.3, 0.5, -0.81], up)
  const back = [0, 1, 2].map((r) => data[84 + 4 * r] * t[0] + data[85 + 4 * r] * t[1] + data[86 + 4 * r] * t[2])
  near(back[0], 0.3, 1e-5, 'x')
  near(back[1], 0.5, 1e-5, 'y')
  near(back[2], -0.81, 1e-5, 'z')
})

test('Sky uniform: the sun, the analytic flag, the up and altitude under the eye, the colours', () => {
  const noon = Date.parse('2026-12-14T01:50:00Z')
  const eye = eyeAt(SYDNEY.lon, SYDNEY.lat, 400e3)
  const sky = globeSky({ globe, eye, instant: noon, preset: DAY, day: DAY, night: NIGHT })
  const data = new Float32Array(128)
  globeData(globe, eye, data, undefined, sky)
  near(dot([data[96], data[97], data[98]], sky.sun), 1, 1e-6, 'sun')
  assert.equal(data[99], 1)
  near(dot([data[100], data[101], data[102]], sky.up), 1, 1e-6, 'up')
  near(data[103], 400e3 * SCALE, 1, 'altitude (world units)')
  near(data[104], DAY.top[0], 1e-6, 'day top')
  near(data[116], NIGHT.top[0], 1e-6, 'night top')
  assert.equal(data[83], 1) // in space
  // Look mode: the cube (flag 0); no globe: flat sky, up +y.
  globeData(globe, eye, data, undefined, globeSky({ globe, eye, preset: DAY }))
  assert.equal(data[99], 0)
  globeData(null, eye, data)
  assert.equal(data[99], 0)
  assert.equal(data[101], 1)
  // The old 96-float array still works (no sky part).
  globeData(globe, eye, new Float32Array(96), undefined, sky)
})

test('Globe camera: the fog keeps its altitude scale after a look change replaces it', () => {
  let fog = new Fog('#c4cfdb', 260, 3200)
  const cam = globeCamera(globe, { fog: () => fog })
  const camera = new PerspectiveCamera(45, 1.6, 0.5, 9000)
  camera.position.copy(eyeAt(LONDON.lon, LONDON.lat, 400e3))
  cam.update(camera, null)
  near(fog.far, 3200 * 100, 2000, 'day fog far at 400 km')
  // The Night look (london.js setNight) makes a new Fog with its own distances.
  fog = new Fog('#303542', 130, 492)
  cam.update(camera, null)
  near(fog.far, 492 * 100, 400, 'night fog far at 400 km')
  camera.position.copy(eyeAt(LONDON.lon, LONDON.lat, 2))
  cam.update(camera, null)
  assert.equal(fog.far, 492)
})
