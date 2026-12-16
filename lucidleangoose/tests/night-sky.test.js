// Night in a globe world (docs/sun-sky-20261214.md, section 6): the stars'
// axes, the sky cube that follows the sun under the eye, the light of the
// Lucid fields, the night glow of place-layer models and the uniform slots
// the shaders read.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, BoxGeometry, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three'
import { DOCKLANDS, enuBasis, globeFrame, localFrame } from '../src/engine/geo-frame.js'
import { sunEquatorial } from '../src/engine/time-systems.js'
import {
  CUBE_STEP,
  NIGHT_AMBIENT,
  globeSky,
  lightAt,
  nightGlow,
  starBasis,
  sunInFrame,
  turnFromUp,
  turnToUp,
} from '../src/engine/sun-sky.js'
import { globeData } from '../src/engine/gpu-ocean.js'
import { markNightWindows } from '../src/engine/place-layers-scene.js'

const SCALE = 0.1
const frame = localFrame(DOCKLANDS)
const globe = globeFrame(frame, { scale: SCALE })
const D2R = Math.PI / 180
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, what + ': ' + a + ' vs ' + b)
const DAY = { sun: [0.77, 0.43, -0.67], light: 2.05, top: [0.12, 0.28, 0.502], middle: [0.278, 0.547, 0.816], horizon: [0.844, 0.855, 0.868] }
const NIGHT = { ...DAY, night: true, sun: [0.77, -0.34, -0.67], light: 0.035, ambient: 0.072, top: [0.054, 0.064, 0.095], middle: [0.128, 0.15, 0.198], horizon: [0.189, 0.196, 0.224] }
const eyeAt = (lon, lat, alt) => new Vector3(...globe.point(lon, lat, alt).map((v) => v * SCALE))
const SYDNEY = { lon: 151.2093, lat: -33.8688 }
const LONDON = { lon: -0.0195, lat: 51.5049 }
const MIDNIGHT = Date.parse('2026-12-14T00:00:00Z')
const SYD_NOON = Date.parse('2026-12-14T01:50:00Z')
const apply = (rows, v) => rows.map((r) => dot(r, v))

test('turnFromUp undoes turnToUp, also at the antipode of the frame', () => {
  for (const up of [globe.tangentAt(SYDNEY.lon, SYDNEY.lat).up, [0, 1, 0], [0, -1, 0], globe.tangentAt(40, -10).up]) {
    const v = [0.3, 0.5, -0.81]
    const back = turnFromUp(turnToUp(v, up), up)
    for (let i = 0; i < 3; i++) near(back[i], v[i], 1e-12, 'component ' + i)
    // The up itself goes to +y.
    const y = turnFromUp(up, up)
    near(y[1], 1, 1e-12, 'up to +y')
  }
})

test('Star axes: a rotation; the sun at its right ascension and declination; one sidereal day returns them', () => {
  const rows = starBasis(frame, MIDNIGHT)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) near(dot(rows[i], rows[j]), i === j ? 1 : 0, 1e-6, 'orthonormal ' + i + j)
  // The celestial z of London's up is the sine of its latitude (the pole's height).
  const up = globe.tangentAt(LONDON.lon, LONDON.lat).up
  near(apply(rows, up)[2], Math.sin(LONDON.lat * D2R), 1e-4, 'pole height')
  // The sun in celestial axes is at its RA and declination: the stars and the sun agree.
  for (const ms of [MIDNIGHT, SYD_NOON, Date.parse('2026-06-21T12:00:00Z')]) {
    const { declination_deg: dec, right_ascension_deg: ra } = sunEquatorial(ms)
    const c = apply(starBasis(frame, ms), sunInFrame(frame, ms))
    const want = [Math.cos(dec * D2R) * Math.cos(ra * D2R), Math.cos(dec * D2R) * Math.sin(ra * D2R), Math.sin(dec * D2R)]
    for (let i = 0; i < 3; i++) near(c[i], want[i], 2e-4, 'sun in celestial axes ' + i)
  }
  // After one sidereal day (86164.09 s) a scene direction points at the same star again.
  const later = starBasis(frame, MIDNIGHT + 86164091)
  const a = apply(rows, up),
    b = apply(later, up)
  for (let i = 0; i < 3; i++) near(a[i], b[i], 1e-4, 'sidereal day ' + i)
})

test('The sky state carries the star axes in both modes', () => {
  const eye = eyeAt(LONDON.lon, LONDON.lat, 2e7)
  const instant = globeSky({ globe, eye, instant: MIDNIGHT, preset: DAY, day: DAY, night: NIGHT })
  assert.deepEqual(instant.stars, starBasis(frame, MIDNIGHT))
  const look = globeSky({ globe, eye, preset: DAY, now: MIDNIGHT })
  assert.deepEqual(look.stars, starBasis(frame, MIDNIGHT))
  // The uniform: rows at 128, 132, 136, flag at 131; none without a globe.
  const data = new Float32Array(140)
  globeData(globe, eye, data, undefined, instant)
  near(data[128], instant.stars[0][0], 1e-6, 'row x')
  near(data[138], instant.stars[2][2], 1e-6, 'row z')
  assert.equal(data[131], 1)
  globeData(null, eye, data)
  assert.equal(data[131], 0)
  assert.equal(data[128], 0)
  // A 128-float array (an older caller) still works.
  globeData(globe, eye, new Float32Array(128), undefined, instant)
})

test('The sky cube follows the sun under the eye in the air, and keeps the frame origin\'s above it', () => {
  // Sydney at its noon, from 2 km: the cube's sun is high and its colours are the day's.
  const syd = globeSky({ globe, eye: eyeAt(SYDNEY.lon, SYDNEY.lat, 2000), instant: SYD_NOON, preset: DAY, day: DAY, night: NIGHT })
  near(syd.cube.sun[1], syd.sunUp, 0.03, 'cube sun elevation = sun under the eye')
  assert.deepEqual(syd.cube.top, DAY.top)
  // London at the same instant: night colours, the sun below the cube's horizon.
  const ldn = globeSky({ globe, eye: eyeAt(LONDON.lon, LONDON.lat, 2), instant: SYD_NOON, preset: DAY, day: DAY, night: NIGHT })
  assert.ok(ldn.cube.sun[1] < 0)
  assert.deepEqual(ldn.cube.top.map((v) => Math.round(v * 1e3)), NIGHT.top.map((v) => Math.round(v * 1e3)))
  // Near London the cube's sun is the frame sun, to the quantum.
  for (let i = 0; i < 3; i++) near(ldn.cube.sun[i], ldn.sun[i], CUBE_STEP, 'London cube sun ' + i)
  // Over Sydney from orbit (above 150 km): the frame origin's (London's) sun, as before.
  const orbit = globeSky({ globe, eye: eyeAt(SYDNEY.lon, SYDNEY.lat, 4e5), instant: SYD_NOON, preset: DAY, day: DAY, night: NIGHT })
  for (let i = 0; i < 3; i++) near(orbit.cube.sun[i], ldn.cube.sun[i], 1e-12, 'orbit cube sun ' + i)
  // Few bakes: an hour of dusk at London in 1-minute steps.
  const keys = new Set()
  for (let m = 0; m < 60; m++) {
    const s = globeSky({ globe, eye: eyeAt(LONDON.lon, LONDON.lat, 40), instant: Date.parse('2026-12-14T15:30:00Z') + m * 6e4, preset: DAY, day: DAY, night: NIGHT })
    keys.add(JSON.stringify(s.cube))
  }
  console.log(`# sky cube bakes in one hour of London dusk at 1-minute steps: ${keys.size} (each step changes the sun by 0.25 degree)`)
  assert.ok(keys.size <= 25, String(keys.size))
})

test('Lucid fields: the meshes\' sun and its light at the field', () => {
  const ldn = globeSky({ globe, eye: eyeAt(LONDON.lon, LONDON.lat, 40), instant: MIDNIGHT, preset: DAY, day: DAY, night: NIGHT })
  const dark = lightAt(globe, ldn, eyeAt(LONDON.lon, LONDON.lat, 0))
  assert.deepEqual(dark.sun, ldn.sun)
  assert.equal(dark.key, 0)
  assert.equal(dark.ambient, NIGHT_AMBIENT)
  const lit = lightAt(globe, ldn, eyeAt(179.9805, -51.5049, 0))
  assert.equal(lit.key, 1)
  assert.equal(lit.ambient, 1)
  // Look mode: the look's sun; the night look's sun is below the local horizon.
  const look = globeSky({ globe, eye: eyeAt(SYDNEY.lon, SYDNEY.lat, 40), preset: NIGHT })
  assert.equal(lightAt(globe, look, eyeAt(SYDNEY.lon, SYDNEY.lat, 0)).key, 0)
  assert.equal(lightAt(null, ldn, new Vector3()), null)
  assert.equal(lightAt(globe, null, new Vector3()), null)
})

test('Night glow of place-layer models: none by day, full from -6 degrees', () => {
  const at = (deg) => nightGlow(Math.sin(deg * D2R))
  assert.equal(at(10), 0)
  assert.equal(at(-7), 1)
  assert.ok(at(0) > 0.2 && at(0) < 0.8)
})

test('markNightWindows marks the lit materials of a hosted model, not basic or emissive ones', () => {
  const root = new Group()
  const glazing = new MeshStandardMaterial({ name: 'Glazing' })
  const lamp = new MeshStandardMaterial({ emissive: 0xffaa66 })
  const post = new MeshBasicMaterial()
  const g = new BoxGeometry()
  root.add(new Mesh(g, glazing), new Mesh(g, glazing), new Mesh(g, [lamp, post]))
  assert.equal(markNightWindows(root), 1)
  assert.equal(glazing.userData.nightWindows, 1)
  assert.equal(lamp.userData.nightWindows, undefined)
  assert.equal(post.userData.nightWindows, undefined)
})

test('Shaders read the slots the CPU writes', async () => {
  const fs = await import('node:fs')
  const mesh = fs.readFileSync(new URL('../src/engine/gpu-mesh.js', import.meta.url), 'utf8')
  // The gain only at night (nightOn), the window clock in glow and haze.xyz (night-windows.js windowClock).
  assert.match(mesh, /values\[75\] = kind === 0 && nightOn \? \(\(m\.userData\?\.nightWindows \?\? 0\) \* emitters\.window\) \/ 0\.62 : 0/)
  assert.match(mesh, /const w = clock\.gpu\n\s+values\[76\] = w\[0\]\n\s+values\[77\] = w\[1\]\n\s+values\[78\] = w\[2\]/)
  assert.match(mesh, /values\[72\] = w\[3\]\n\s+values\[73\] = w\[4\]\n\s+values\[74\] = w\[5\]/)
  assert.match(mesh, /if\(draw\.haze\.w>0\.\)\{rgb\+=buildingNight\(i\.wall,i\.panel,/)
  // The night glow's edges in the shader are nightGlow's.
  assert.match(mesh, /let night=1\.-smoothstep\(-\.1,\.05,dot\(sun,upAt\(wp\)\)\);/)
  const lucid = fs.readFileSync(new URL('../src/engine/gpu-lucid.js', import.meta.url), 'utf8')
  assert.match(lucid, /state\[86\] = light\.ambient/)
  assert.match(lucid, /state\[87\] = light\.key/)
  const ocean = fs.readFileSync(new URL('../src/engine/gpu-ocean.js', import.meta.url), 'utf8')
  assert.match(ocean, /starX: vec4f, starY: vec4f, starZ: vec4f/)
  // 140 floats, the cloud layer's vec4 (docs/beauty-20261215.md) and the whale's water frame (two vec4s).
  assert.match(ocean, /new Float32Array\(152\)/)
  assert.match(ocean, /cloud: vec4f,/)
  assert.match(ocean, /whaleAt: vec4f,[^\n]*\n\s+whaleAxes: vec4f,/)
})

test('XR: the loop updates the sun and sky from the head pose each submitted frame', async () => {
  const fs = await import('node:fs')
  const xr = fs.readFileSync(new URL('../src/engine/world-xr.js', import.meta.url), 'utf8')
  // After prepareScene (the window camera's stream update), with the head placed in the scene by the rig.
  assert.match(xr, /prepareScene\([^\n]+\)\n[\s\S]{0,400}rig\.pose\(head, pose\.transform\)\n\s+world\.updateSky\(head, player\.controls\)/)
  const moglob = fs.readFileSync(new URL('../src/worlds/moglob.js', import.meta.url), 'utf8')
  assert.match(moglob, /world\.updateSky = updateSky/)
})
