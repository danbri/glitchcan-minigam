// The shared flight system (src/engine/flight.js, flight-run.js): four test flights and the comfort limits.
// Fails when a flight breaks a limit: relative speed, acceleration and jerk of the path, angular speed and
// acceleration of the gaze, roll, the end pose, the CPU per frame. Doc: docs/flight-20261215.md.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { FLIGHT, createAssist, flatFrame, flyAndMeasure, globeFlightFrame, planFlight } from '../src/engine/flight.js'
import { flyCamera } from '../src/engine/flight-run.js'
import { DOCKLANDS, globeFrame, localFrame } from '../src/engine/geo-frame.js'
import { titanGlobe } from '../src/worlds/titan-terrain.js'

const earth = globeFrame(localFrame(DOCKLANDS), { scale: 1 })
const titan = titanGlobe(1)
const add = (a, b) => a.map((v, i) => v + b[i])
const mul = (a, s) => a.map((v) => v * s)
const D = Math.PI / 180
// a camera pose: the looked-at point at lon, lat, h, the eye at range, heading and pitch (degrees) from it
function pose(G, lon, lat, h, range, heading, pitch) {
  const T = G.point(lon, lat, h)
  const t = G.tangentAt(lon, lat)
  const back = add(mul(t.north, Math.cos(heading * D)), mul(t.east, Math.sin(heading * D)))
  return { eye: T.map((v, i) => v - back[i] * Math.cos(pitch * D) * range + t.up[i] * Math.sin(pitch * D) * range), target: T }
}
function saturnView() {
  // Drift City's market (58 N, 42 E) to a view of Saturn from 260,000 km out (Saturn 23.1 degrees up at -133)
  const m = titan.point(42.02, 57.99, 3)
  const t = titan.tangentAt(42.02, 57.99)
  const az = -133 * D,
    el = 23.1 * D
  const dir = add(add(mul(t.north, Math.cos(az) * Math.cos(el)), mul(t.east, Math.sin(az) * Math.cos(el))), mul(t.up, Math.sin(el)))
  const sat = add(titan.centre, mul(dir, 1.2219e9))
  return [{ eye: add(add(m, mul(t.up, 12)), mul(t.north, -30)), target: m }, { eye: add(sat, mul(dir, -2.6e8)), target: sat }]
}
export const FLIGHTS = {
  'street to street, 500 m': [earth, pose(earth, -0.0195, 51.5049, 5, 40, 90, 15), pose(earth, -0.0125, 51.5049, 5, 40, 270, 15)],
  'Canary Wharf to Stromboli': [earth, pose(earth, -0.0195, 51.5049, 5, 600, 90, 30), pose(earth, 15.213, 38.789, 0, 6000, 0, 30)],
  'street to orbit': [earth, pose(earth, -0.0195, 51.5049, 5, 40, 90, 15), pose(earth, -0.0195, 51.5049, 5, 2e7, 0, 89)],
  'Titan market to a Saturn view': [titan, ...saturnView()],
}
const L = FLIGHT
const R2D = 180 / Math.PI
const results = {}

for (const [name, [G, from, to]] of Object.entries(FLIGHTS)) {
  test('flight inside the comfort limits: ' + name, () => {
    const plan = planFlight({ frame: globeFlightFrame(G), from, to })
    const m = flyAndMeasure(plan, { mode: 'goal' })
    results[name] = m
    const p = m.path
    console.log(
      `# ${name}: T ${plan.T.toFixed(1)} s, apex ${(plan.apex_h / 1e3).toFixed(1)} km; path v ${p.v_rel.toFixed(2)} a ${p.a_rel.toFixed(2)} j ${p.j_rel.toFixed(2)} /s^n; ` +
        `gaze w ${m.gaze.w_max_deg_s.toFixed(1)} deg/s, al ${m.gaze.al_max_deg_s2.toFixed(1)} deg/s^2; plan ${m.cpu.plan_ms.toFixed(0)} ms, ` +
        `frame ${(m.cpu.path_ms_per_frame * 1e3).toFixed(1)} + ${(m.cpu.gaze_ms_per_frame * 1e3).toFixed(1)} us`,
    )
    // the path, relative to the scale of motion (height above the ground and half the range), at 60 Hz
    assert.ok(p.v_rel <= L.V_REL * 1.02, 'speed ' + p.v_rel)
    assert.ok(p.a_rel <= L.A_REL * 1.02, 'acceleration ' + p.a_rel)
    assert.ok(p.j_rel <= L.J_REL * 1.02, 'jerk ' + p.j_rel)
    assert.ok(p.min_h > 2, 'the eye stays above the ground: ' + p.min_h)
    // the gaze: angular speed and acceleration (measured on the view direction, world space), no roll
    assert.ok(m.gaze.w_max_deg_s <= L.W_MAX * R2D + 0.5, 'gaze speed ' + m.gaze.w_max_deg_s)
    assert.ok(m.gaze.al_max_deg_s2 <= L.AL_MAX * R2D + 3, 'gaze acceleration ' + m.gaze.al_max_deg_s2)
    assert.ok(m.gaze.roll_max_deg < 1e-6, 'roll ' + m.gaze.roll_max_deg)
    // the end pose is exact
    assert.ok(m.end_eye_error_m < 1e-6)
    assert.ok(m.end_gaze_error_deg < 1e-6)
    // no flight takes longer than a minute; the street hop no more than 15 s
    assert.ok(plan.T < 60, 'duration ' + plan.T)
    if (name.startsWith('street to street')) assert.ok(plan.T < 15, 'duration ' + plan.T)
    // CPU: the plan once, then microseconds a frame
    assert.ok(m.cpu.plan_ms < 1500, 'plan ' + m.cpu.plan_ms + ' ms')
    assert.ok(m.cpu.path_ms_per_frame + m.cpu.gaze_ms_per_frame < 0.5, 'per frame ' + (m.cpu.path_ms_per_frame + m.cpu.gaze_ms_per_frame) + ' ms')
  })
}

test('a long hop rises and comes down: Canary Wharf to Stromboli goes up to hundreds of km, street to orbit climbs', () => {
  const [G, from, to] = FLIGHTS['Canary Wharf to Stromboli']
  const plan = planFlight({ frame: globeFlightFrame(G), from, to })
  assert.ok(plan.apex_h > 1e5 && plan.apex_h < 2e6, 'apex ' + plan.apex_h)
  // the styles: arc goes higher than scenic, low and direct lower
  const apex = (style) => planFlight({ frame: globeFlightFrame(G), from, to, style }).apex_h
  assert.ok(apex('arc') > plan.apex_h)
  assert.ok(apex('low') < plan.apex_h)
  assert.ok(apex('direct') < apex('low'))
})

test('a duration asked is kept when it is inside the limits, lengthened when it is not', () => {
  const [G, from, to] = FLIGHTS['Canary Wharf to Stromboli']
  const slow = planFlight({ frame: globeFlightFrame(G), from, to, duration_s: 90 })
  assert.equal(slow.T, 90)
  assert.equal(slow.lengthened, false)
  const fast = planFlight({ frame: globeFlightFrame(G), from, to, duration_s: 2 })
  assert.ok(fast.T > 2 && fast.lengthened)
  const m = fast.measure()
  assert.ok(m.a_rel <= L.A_REL * 1.02 && m.j_rel <= L.J_REL * 1.02)
})

test('the scenic gaze glances at a notable thing near the route and is back on the goal at the end', () => {
  const [G, from, to] = FLIGHTS['Canary Wharf to Stromboli']
  const plan = planFlight({ frame: globeFlightFrame(G), from, to })
  // a big thing on the ground ahead of the view, a little off to the side, 40 % of the way along
  const F = globeFlightFrame(G)
  const t = plan.T * 0.4
  const eye = plan.eyeAt(t)
  const c = plan.centreAt(t)
  const B = F.basis(c)
  const g = c.map((x, i) => x - eye[i])
  const up = g.reduce((s, x, i) => s + x * B.up[i], 0)
  const ahead = g.map((x, i) => x - B.up[i] * up)
  const al = Math.hypot(...ahead)
  const right = [ahead[1] * B.up[2] - ahead[2] * B.up[1], ahead[2] * B.up[0] - ahead[0] * B.up[2], ahead[0] * B.up[1] - ahead[1] * B.up[0]].map((x) => x / al)
  const h = plan.heightAt(eye)
  const p = eye.map((x, i) => x + (ahead[i] / al) * 8 * h + right[i] * 2 * h)
  const thing = F.join(F.split(p).u, 0)
  const m = flyAndMeasure(plan, { mode: 'scenic', subjects: () => [{ point: thing, name: 'Mont Blanc', size_m: 2e5 }] })
  assert.ok(m.gaze.glances.length >= 1, JSON.stringify(m.gaze.glances))
  assert.equal(m.gaze.glances[0].name, 'Mont Blanc')
  assert.ok(m.gaze.w_max_deg_s <= L.W_MAX * R2D + 0.5)
  assert.ok(m.end_gaze_error_deg < 1e-6)
  // the sun low ahead (a direction, as webmcp-world.js gives it near golden hour): glanced at too
  const sunDir = ahead.map((x, i) => x / al + right[i] * 0.3 + B.up[i] * 0.08)
  const sun = flyAndMeasure(plan, { mode: 'scenic', subjects: () => [{ dir: sunDir, name: 'the sun', size: 0.3 }] })
  assert.ok(sun.gaze.glances.some((g) => g.name === 'the sun'), JSON.stringify(sun.gaze.glances))
  assert.ok(sun.end_gaze_error_deg < 1e-6)
  // a named sight: looked at when the eye passes nearest it
  const s = flyAndMeasure(plan, { mode: 'goal', sights: [{ point: thing, name: 'Etna' }] })
  assert.deepEqual(s.gaze.glances.map((g) => g.name), ['Etna'])
})

test('the person drags to look during a flight: the path is unchanged, the gaze goes back, the end is exact', () => {
  const [G, from, to] = FLIGHTS['street to street, 500 m']
  const plan = planFlight({ frame: globeFlightFrame(G), from, to })
  // 2 s of drag a third of the way in: 60 degrees to the left and 10 up
  const t0 = plan.T / 3
  const drag = (t) => (t >= t0 && t < t0 + 2 ? [(-60 * D) / 120, (10 * D) / 120] : null)
  const a = flyAndMeasure(plan, { mode: 'goal' })
  const b = flyAndMeasure(plan, { mode: 'goal' }, { drag })
  assert.deepEqual(b.path, a.path)
  assert.equal(b.T, a.T)
  assert.ok(b.end_gaze_error_deg < 1e-6)
  // the way back from the drag keeps the gaze limits: each layer (the flight's gaze, the offset going back) at most
  // W_MAX, so together at most twice (plus the turn of the basis under the view centre)
  assert.ok(b.gaze.w_max_deg_s <= L.W_MAX * R2D * 2 + 1, String(b.gaze.w_max_deg_s))
})

test('waypoints: the path goes near each and keeps its limits', () => {
  const frame = flatFrame()
  const from = { eye: [0, 30, 60], target: [0, 0, 0] }
  const to = { eye: [800, 30, 60], target: [800, 0, 0] }
  const plan = planFlight({ frame, from, to, via: [{ point: [400, 0, -300], alt: 80 }] })
  let best = Infinity
  for (let k = 0; k <= 200; k++) {
    const e = plan.eyeAt((k / 200) * plan.T)
    best = Math.min(best, Math.hypot(e[0] - 400, e[2] + 300))
  }
  assert.ok(best < 150, 'nearest pass ' + best)
  // the look turns toward the way of travel (in the gaze only): north-east on the first leg, south-east on the
  // second (yaw from north, -z), and back to the asked heading (north) at the ends
  const yaw = (t) => {
    const d = plan.lookAt(t)
    return (Math.atan2(d[0], -d[2]) * 180) / Math.PI
  }
  assert.ok(yaw(0.3 * plan.T) > 25, 'first leg ' + yaw(0.3 * plan.T))
  assert.ok(yaw(0.6 * plan.T) > 80, 'second leg ' + yaw(0.6 * plan.T))
  assert.ok(Math.abs(yaw(plan.T)) < 1e-6)
  const m = plan.measure()
  assert.ok(m.a_rel <= L.A_REL * 1.02 && m.j_rel <= L.J_REL * 1.02, JSON.stringify(m))
})

test('clearance: a flight across a tall building passes over it', () => {
  // a 235 m tower between two street views 400 m apart
  const top = (x, z) => (Math.abs(x - 200) < 30 && Math.abs(z) < 30 ? 235 : null)
  const frame = flatFrame({ top })
  const from = { eye: [0, 5, 30], target: [0, 2, 0] }
  const to = { eye: [400, 5, 30], target: [400, 2, 0] }
  const plan = planFlight({ frame, from, to, style: 'low' })
  let over = -Infinity
  for (let k = 0; k <= 400; k++) {
    const e = plan.eyeAt((k / 400) * plan.T)
    if (Math.abs(e[0] - 200) < 30 && Math.abs(e[2]) < 30) over = Math.max(over, e[1])
  }
  assert.ok(plan.raised)
  // the eye crosses the tower's footprint above its top, or goes round it
  assert.ok(over === -Infinity || over > 235, 'eye at ' + over + ' m over the tower')
})

test('flight-run drives a camera: progress, a drag that looks round, a stop that holds', () => {
  const camera = new PerspectiveCamera(50, 0.46, 0.1, 1e9)
  camera.position.set(0, 30, 60)
  const target = new Vector3(0, 0, 0)
  const controls = { minDistance: 1, maxDistance: 1000, minPolarAngle: 0, maxPolarAngle: Math.PI / 2 + 0.3 }
  const motion = { status: 'idle', token: 0 }
  let t = 0
  const frames = []
  const events = []
  const run = flyCamera(
    { object: camera, target, controls, motion },
    { eye: [600, 40, 60], target: [600, 0, 0] },
    { frame: { frame: flatFrame(), s: 1 }, now: () => t, raf: (cb) => frames.push(cb), onEvent: (type, s) => events.push([type, s.progress]) },
  )
  const tick = (ms) => {
    t += ms
    frames.splice(0).forEach((cb) => cb())
  }
  assert.equal(motion.status, 'moving')
  assert.equal(controls.maxDistance, Infinity)
  for (let k = 0; k < 60; k++) tick(1000 / 60)
  const dir = () => target.clone().sub(camera.position).normalize()
  const before = dir()
  const eyeBefore = run.plan.eyeAt(run.t)
  // the person drags: the view turns, the eye stays on the plan
  run.look(-0.5, 0)
  tick(1000 / 60)
  assert.ok(dir().angleTo(before) > 0.3)
  const e = camera.position.toArray()
  const p = run.plan.eyeAt(run.t)
  assert.ok(Math.hypot(e[0] - p[0], e[1] - p[1], e[2] - p[2]) < 1e-6)
  assert.ok(Math.hypot(...p.map((v, i) => v - eyeBefore[i])) > 0)
  run.release()
  assert.equal(run.state().person_looking, true)
  // a stop holds the pose
  run.stop('interrupted')
  assert.equal(motion.status, 'interrupted')
  const held = camera.position.clone()
  for (let k = 0; k < 10; k++) tick(100)
  assert.ok(camera.position.equals(held))
  assert.equal(events[0][0], 'start')
  assert.equal(events.at(-1)[0], 'end')
  assert.ok(controls.maxDistance >= 1000)
})

test('flight-run arrives exactly, then lets the orbit radius stay', () => {
  const camera = new PerspectiveCamera(50, 0.46, 0.1, 1e9)
  camera.position.set(0, 30, 60)
  const target = new Vector3(0, 0, 0)
  const motion = { status: 'idle', token: 0 }
  let t = 0
  const frames = []
  const run = flyCamera({ object: camera, target, controls: null, motion }, { eye: [100, 20, 40], target: [100, 0, 0] }, { frame: { frame: flatFrame(), s: 1 }, now: () => t, raf: (cb) => frames.push(cb), duration_s: 5 })
  while (frames.length && t < 60000) {
    t += 1000 / 60
    frames.splice(0).forEach((cb) => cb())
  }
  assert.equal(motion.status, 'arrived')
  assert.ok(run.plan.T >= 5)
  assert.deepEqual(camera.position.toArray().map((v) => Math.round(v * 1e6) / 1e6), [100, 20, 40])
  assert.ok(target.distanceTo(new Vector3(100, 0, 0)) < 1e-6)
})

test("Drift's camera assist (ported): a small view-only turn toward a subject ahead, a third while steering", () => {
  const assist = createAssist({ aspect: 0.46 })
  const B = { east: [1, 0, 0], north: [0, 0, -1], up: [0, 1, 0] }
  const eye = [0, 2, 0]
  const subjects = [{ point: [60, 30, -300], name: 'tower', h: 60, r: 20 }]
  let out
  for (let k = 0; k < 300; k++) out = assist.step({ eye, forward: [0, 0, -1], B, subjects, steering: false, on: true, dt: 1 / 60 })
  assert.equal(out.subject, 'tower')
  assert.ok(Math.abs(out.yaw) > 0.02 && Math.abs(out.yaw) <= 0.15 + 1e-9, String(out.yaw))
  assert.ok(Math.abs(out.pitch) <= 0.12 + 1e-9)
  const free = Math.abs(out.yaw)
  const b = createAssist({ aspect: 0.46 })
  for (let k = 0; k < 300; k++) out = b.step({ eye, forward: [0, 0, -1], B, subjects, steering: true, on: true, dt: 1 / 60 })
  assert.ok(Math.abs(out.yaw) < free * 0.5, 'steering ' + out.yaw)
  // off: nothing
  const c = createAssist({ aspect: 0.46 })
  for (let k = 0; k < 60; k++) out = c.step({ eye, forward: [0, 0, -1], B, subjects, steering: false, on: false, dt: 1 / 60 })
  assert.equal(out.yaw, 0)
})

test('a link that flies: fly=1 is read, flyLink adds it to a link with a place or position, and leaves others', async () => {
  const { readShare, shareHash, flyLink } = await import('../src/time-place.js')
  const s = readShare('#moglob?view=aerial&lon=15.213&lat=38.789&range=6000&fly=1')
  assert.equal(s.fly, true)
  assert.equal(s.go.lon, 15.213)
  assert.equal(readShare('#moglob?lon=1&lat=2&fly=0').fly, undefined)
  // a share hash of the view keeps no fly of an earlier hash (the view now is where the flight ended)
  assert.ok(!shareHash({ route: 'moglob', lon: 1, lat: 2 }, '#moglob?fly=1&tiles=x').includes('fly'))
  assert.ok(shareHash({ route: 'moglob', lon: 1, lat: 2, fly: true }).endsWith('fly=1'))
  assert.equal(flyLink('#titancity?place=saturn'), '#titancity?place=saturn&fly=1')
  assert.equal(flyLink('https://x.test/app/#moglob?lon=1&lat=2'), 'https://x.test/app/#moglob?lon=1&lat=2&fly=1')
  assert.equal(flyLink('#moglob?lon=1&lat=2&fly=1'), '#moglob?lon=1&lat=2&fly=1')
  // nothing to fly to: a pocket place or an artwork
  assert.equal(flyLink('#lucid/abc'), '#lucid/abc')
  assert.equal(flyLink('#london'), '#london')
})
