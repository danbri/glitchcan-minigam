// Reduced-order trot for short appearances on a level surface. SI units.
// Track a live point of interest, count turns from bearing and leave via the
// bank. The clock schedules diagonal support, never distance or completion.
import { forceLength, forceVelocity } from '../engine/characters/anatomy.js'
import { limbIK, minJerk, toTrunk } from '../engine/characters/whole-body.js'
// Timing from James P. Charles et al. (2025), University of Liverpool.
// https://doi.org/10.17638/datacat.liverpool.ac.uk/3038 • CC BY 4.0
// https://creativecommons.org/licenses/by/4.0/ • dog medians, see docs/claudio-data.md.
import reference from '../../docs/claudio-trot.json' with { type: 'json' }
import { createClaudioBody } from './claudio-body.js'

const { sin, cos, atan2, hypot, abs, min, max, PI, exp } = Math
const clamp = (x, a, b) => min(b, max(a, x))
const wrap = (x) => atan2(sin(x), cos(x))
const dt = 1 / 120,
  g = 9.81,
  tau = PI * 2
const ref = reference.metrics

// Project a desired force onto the available opposing muscles. Positive
// ground thrust requires retracting the loaded leg. Estimate fibre rate
// from the foot velocity relative to its root through a virtual strut.
// This is a moment budget at the girdle, not full inverse dynamics.
function drive(pair, request, rate, height) {
  let push = 0
  for (const m of pair) {
    const v = (-m.arm * rate) / (m.optimal * m.vmax)
    const norm = 1 - (m.arm * (m.j.angle - m.j.rest)) / m.optimal
    const capacity = m.fmax * forceLength(norm) * forceVelocity(v)
    const u = clamp((-request * height) / (m.arm * max(0.01, capacity)), 0, 1)
    m.a += (u - m.a) * (1 - exp(-dt / (u > m.a ? pair.rise : pair.fall)))
    m.force = capacity * m.a
    push -= (m.arm * m.force) / height
  }
  return push
}
function pawDrive(sim, joint) {
  const pair = sim.muscles.filter((m) => m.j === joint)
  pair.rise = sim.body.activation
  pair.fall = sim.body.deactivation
  for (const m of pair) m.a = 0
  return pair
}

function foot(sim, l) {
  return {
    l,
    offset: l.side > 0 === l.fore ? 0 : 0.5,
    fore: pawDrive(sim, l.joints[0]),
    side: pawDrive(sim, l.ab),
    duty: (l.fore ? ref.front_duty : ref.rear_duty).median,
    anchor: null,
    down: false,
  }
}

// Advance the proposed landing to the middle of support, including
// inside/outside travel on a curve. Anchor in world coordinates until
// lift-off. Never advance a planted paw to hide an unreachable target.
function placement(s, p, seconds) {
  const a = s.yaw + s.turn * seconds
  const h = s.yaw + 0.5 * s.turn * seconds
  const x = p.l.attach[0] + 0.28 * sin(s.lean),
    z = p.l.attach[2]
  return [
    s.x + s.speed * seconds * sin(h) + x * cos(a) + z * sin(a),
    s.z + s.speed * seconds * cos(h) - x * sin(a) + z * cos(a),
  ]
}

function plan(s, goal, props, options) {
  const x = s.x - goal.x,
    z = s.z - goal.z,
    r = max(0.01, hypot(x, z)),
    b = atan2(x, z)
  const dir = options.direction
  const entry = dir === 1 ? 0 : PI
  if (s.mode === 'enter' && x > -0.12) {
    s.mode = 'lap'
    s.arc = dir * wrap(b - entry)
    s.bearing = b
  }
  if (s.mode === 'lap') {
    s.arc += dir * wrap(b - s.bearing)
    s.bearing = b
    if (s.arc >= (options.laps + 0.5) * tau - 0.08) s.mode = 'leave'
  }
  if (s.mode === 'leave' && s.x < options.gate) s.mode = 'gone'
  const circling = s.mode === 'lap'
  const radius = 1.29 + 0.13 * cos(s.arc * 0.53) + 0.07 * sin(2 * s.arc)
  const cue = options.cue
  const beat = options.beat
  const prepare = cue !== 'none' ? exp(-(((s.arc - beat) / 0.56) ** 2)) : 0
  let speed = circling ? ref.speed_m_s.median + 0.21 * sin(2 * s.arc + 0.4) - 0.48 * prepare : 2.63
  let dx, dz
  // Evaluate obstructions in the path frame. Deflect the intended radius
  // or lane in advance. Choosing a new side from the instantaneous heading
  // every tick led to alternation and frozen exits at a centred obstacle.
  if (circling) {
    let lane = radius
    for (const p of props) {
      const px = p.x - goal.x,
        pz = p.z - goal.z
      const dist = hypot(px, pz),
        clearance = dist - p.r
      if (clearance > 2 || dist < 0.6) continue
      const delta = wrap(dir * (atan2(px, pz) - b) - 0.38)
      const w = exp(-((delta / 1.13) ** 2))
      lane = min(lane, radius - w * max(0, radius - max(0.98, clearance - 0.62)))
      speed = min(speed, 2.24 - w * 0.64)
    }
    const k = 1.8 * (lane - r)
    dx = (dir * z + k * x) / r
    dz = (-dir * x + k * z) / r
  } else {
    dx = s.mode === 'enter' ? 1 : -1
    const line = dir * 1.36 * dx
    let lane = line
    for (const p of props) {
      const gap = abs(p.z - goal.z - line) - p.r
      if (gap > 0.57 || p.x > goal.x) continue
      const ahead = (p.x - s.x) * dx
      const w = exp(-(((ahead - 0.73) / 1.43) ** 2))
      lane = line - Math.sign(line) * max(abs(lane - line), w * (0.74 - gap))
      speed = min(speed, 2.63 - w * 0.82)
    }
    dz = clamp((lane - z) * 1.14, -0.72, 0.72)
    if (s.mode === 'enter') speed -= 0.65 * clamp(1 + x / 2.5, 0, 1)
  }
  const e = wrap(atan2(dx, dz) - s.yaw)
  const forward = clamp((speed * cos(e) - s.speed) * 6, -6, 5)
  const steer = clamp(s.speed * sin(e) * 7 + (circling ? (dir * s.speed ** 2) / r : 0), -4.3, 4.3)
  return {
    forward,
    steer,
    prepare,
    look: clamp(e * 1.1 + (circling ? dir * (0.3 + 0.42 * prepare) : 0), -0.94, 0.94),
  }
}

function advance(s, paws, sim, goal, props, options) {
  const { forward, steer, prepare, look } = plan(s, goal, props, options)
  const mass = sim.body.trunk.mass
  const accel = max(0, s.speed - ref.speed_m_s.median)
  const cycle = clamp(ref.cycle_s.median - 0.075 * (s.speed - ref.speed_m_s.median), 0.31, 0.48)
  s.phase += dt / cycle
  s.t += dt
  const c = cos(s.yaw),
    d = sin(s.yaw)
  let normal = 0
  for (const p of paws) {
    // Shorten outside support in a tight turn so the carpus need not
    // hyperextend as the outer shoulder travels farther and higher.
    const duty = p.duty - 0.12 * accel - 0.055 * max(0, -s.turn * p.l.side)
    const phase = (s.phase + p.offset) % 1
    const was = p.down
    p.down = phase < duty
    p.u = p.down ? 0 : (phase - duty) / (1 - duty)
    // Put the outside forepaw a little farther ahead at touchdown,
    // reserving reach for lift-off with the shoulder high on the bend.
    const lead = dt + (p.l.fore ? 0.009 * clamp(-s.turn * p.l.side, 0, 1.4) : 0)
    if (!p.anchor || (!was && p.down)) p.anchor = placement(s, p, (duty * 0.5 - phase) * cycle + lead)
    const target = placement(s, p, (1 - phase + duty * 0.5) * cycle + lead)
    const w = minJerk(p.u)
    p.x = p.anchor[0] * (1 - w) + w * target[0]
    p.z = p.anchor[1] * (1 - w) + w * target[1]
    p.lift =
      (p.l.fore ? 0.088 : 0.074) * (16 * p.u * p.u * (1 - p.u) * (1 - p.u)) * (1 + 0.62 * (1 - 2 * p.u))
    // Half-sine pulse integrates to each paw's share of body weight.
    p.weight = p.down ? (((p.l.fore ? 0.295 : 0.205) * PI) / (2 * duty)) * sin((PI * phase) / duty) : 0
    normal += p.weight
  }
  const height = sim.trunk.y
  const support = clamp(g + 200 * (0.307 - 0.034 * abs(s.lean) - height) - 15 * s.vy, 0, 2 * g)
  let thrust = 0,
    lateral = 0
  for (const p of paws) {
    const share = p.weight / max(0.42, normal)
    const lever = max(0.25, height + p.l.attach[1])
    let f = drive(p.fore, forward * mass * share, -s.speed / lever, lever)
    let l =
      drive(
        p.side,
        steer * mass * share * p.l.side,
        (-s.turn * p.l.attach[2] * p.l.side) / lever,
        lever,
      ) * p.l.side
    // Friction disc in the deck plane. No traction in flight.
    const n = mass * support * p.weight
    const scale = min(1, (sim.body.contact.mu * n) / max(1e-10, hypot(f, l)))
    f *= scale
    l *= scale
    p.l.force = [l, n, f]
    thrust += f
    lateral += l
  }
  s.vx += ((d * thrust + c * lateral) * dt) / mass
  s.vz += ((c * thrust - d * lateral) * dt) / mass
  s.vy += (support * normal - g) * dt
  sim.trunk.vy = s.vy
  sim.trunk.y += s.vy * dt
  s.x += s.vx * dt
  s.z += s.vz * dt
  s.speed = hypot(s.vx, s.vz)
  const delta = s.speed > 0.08 ? wrap(atan2(s.vx, s.vz) - s.yaw) : 0
  s.turn += (delta / dt - s.turn) * 0.12
  s.yaw += delta
  s.lean += (clamp(-atan2(steer, g), -0.27, 0.27) - s.lean) * 0.085
  s.head += (look - s.head) * 0.09
  s.nod += (-0.117 - 0.145 * prepare - 0.009 * forward - s.nod) * 0.11
  sim.trunk.roll = s.lean
  sim.trunk.pitch = 0.022 + 0.022 * cos(2 * tau * s.phase) + 0.009 * forward
  if (options.cue !== 'none' && s.arc >= options.beat && s.event == null)
    s.event = { kind: options.cue, time: s.t, x: s.x, z: s.z }
}

// Joint limits and link lengths come from the same body as the stance test.
// Use the reach direction as a starting angle for the metapodial. Fold
// the wrist on recovery so the front paw clears before it swings through.
function articulate(s, paws, sim) {
  const c = cos(s.yaw),
    d = sin(s.yaw)
  for (const p of paws) {
    const dx = p.x - s.x,
      dz = p.z - s.z,
      l = p.l
    const target = toTrunk(sim.trunk, [
      dx * c - dz * d,
      (l.fore ? 0.017 : 0.02) + p.lift,
      dx * d + dz * c,
    ])
    const angle = atan2(target[2] - l.attach[2], l.attach[1] - target[1])
    const end = angle + (l.fore ? 0.125 - (0.85 * p.lift) / 0.088 : 0.35 + (0.28 * p.lift) / 0.074)
    const fit = limbIK(l, target, end, { wide: false, fine: true })
    p.error = fit.error
    for (const j of [...l.joints, l.ab]) j.angle = fit.angles[j.name]
  }
  sim.neck.angle = sim.neck.rest + s.nod + 0.025 * sin(tau * s.phase * 2 - 0.8)
  sim.yaw.angle = s.head
  sim.jaw =
    0.16 +
    0.046 * sin(s.t * 10) +
    (s.event?.kind === 'clue' ? 0.22 * exp(-((s.t - s.event.time) * 6)) : 0)
  sim.updateBoneFrames()
  for (const f of sim.fat) sim.trunkPoint(f.at.p, f.p)
}

export function makeRun({ gate, direction = 1, laps = 2, cue = 'none', beat = tau - 0.38 }) {
  const body = createClaudioBody({ settle: 0 }),
    sim = body.sim
  const paws = sim.limbs.map((l) => foot(sim, l))
  const options = { direction, laps, cue, beat, gate }
  const s = {
    mode: 'enter',
    t: 0,
    x: gate,
    z: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    speed: 0,
    yaw: PI / 2,
    turn: 0,
    lean: 0,
    nod: 0,
    head: 0,
    arc: 0,
    phase: 0.18,
    event: null,
  }
  sim.trunk.y = 0.307
  function tick(goal, props = []) {
    if (!s.t) s.z = goal.z + direction * 1.36
    if (s.mode === 'gone') return
    advance(s, paws, sim, goal, props, options)
    articulate(s, paws, sim)
  }
  return { body, sim, paws, s, tick, dt }
}
