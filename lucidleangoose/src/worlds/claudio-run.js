// Reduced-order gallop. Count turns from the bearing of a live focus.
// The clock schedules support. Horizontal momentum changes at contact only.
import { forceLength, forceVelocity } from '../engine/characters/anatomy.js'
import { limbIK, toTrunk } from '../engine/characters/whole-body.js'
import { gallopStep, rotaryLeg } from '../engine/characters/gallop.js'
import { createClaudioBody, claudioScale as scale, CLAUDIO } from './claudio-body.js'

const { sin, cos, atan2, hypot, abs, min, max, PI, exp } = Math
const clamp = (x, a, b) => min(b, max(a, x))
const wrap = (x) => atan2(sin(x), cos(x))
const dt = 1 / 120,
  g = 9.81,
  tau = PI * 2

// Moment budget at the girdle. Estimate fibre rate through a virtual strut.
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
  let speed = circling ? 2.78 + 0.26 * sin(2 * s.arc + 0.4) - 0.57 * prepare : 4.45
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
      if (clearance > 2.42 || dist < 0.6) continue
      // A longer stride sweeps past the post before the trunk arrives.
      const delta = wrap(dir * (atan2(px, pz) - b) - 0.38 * scale)
      const w = clamp((2.42 - clearance) / 0.59, 0, 1) * exp(-((delta / (1.13 * scale)) ** 2))
      lane = min(lane, radius - w * max(0, radius - max(0.98, clearance - 0.82 * scale)))
      speed = min(speed, 3.04 - w * 0.87)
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
      speed = min(speed, 4.45 - w * 2.2)
    }
    dz = clamp((lane - z) * 1.14, -0.72, 0.72)
    if (s.mode === 'enter') speed = min(speed, 2.54 + 1.91 * clamp((-x - 0.84) / 1.35, 0, 1))
  }
  const e = wrap(atan2(dx, dz) - s.yaw)
  const forward = clamp((speed * cos(e) - s.speed) * 8, -7, 6.5)
  // Unbank over the final support instead of asking a planted hind paw
  // to cross the midline as the controller switches onto the exit lane.
  const remaining = (options.laps + 0.5) * tau - 0.08 - s.arc
  const bend = circling ? clamp(remaining / 0.54, 0, 1) : 0
  const steer = clamp(s.speed * sin(e) * 9 + (bend * (dir * s.speed ** 2)) / r, -7.9, 7.9)
  return {
    forward,
    steer,
    prepare,
    look: clamp(e * 1.1 + (circling ? dir * (0.3 + 0.42 * prepare) : 0), -0.94, 0.94),
  }
}

function advance(s, paws, sim, goal, props, options, path) {
  const { forward, steer, prepare, look } = path ?? plan(s, goal, props, options)
  const mass = sim.body.trunk.mass
  let normal = gallopStep(s, paws, dt)
  // On a path, transfer to four pads below running speed. Leave the
  // original free gallop and the pier's start and finish unaltered.
  const running = path ? clamp((hypot(s.vx,s.vz) - 0.06) / 1.9, 0, 1) : 1
  if (running < 1) {
    normal = 0
    s.tuck *= running
    s.pelvis *= running
    for (const p of paws) {
      p.weight = p.weight * running + (p.l.fore ? 0.277 : 0.223) * (1 - running)
      normal += p.weight
      p.lift *= running
      for (let i = 1; i < 3; i++) p.l.attach[i] = p.root[i] + running * (p.l.attach[i] - p.root[i])
    }
  }
  const c = cos(s.yaw),
    d = sin(s.yaw)
  const height = sim.trunk.y
  const support = clamp(
    g + 202 * (0.308 - 0.041 * abs(s.lean) - height / scale) - (15 * s.vy) / Math.sqrt(scale),
    0,
    2 * g,
  )
  let thrust = 0,
    lateral = 0
  for (const p of paws) {
    const share = p.weight / max(0.42, normal)
    const lever = max(0.25 * scale, height + p.l.attach[1])
    let f = drive(p.fore, forward * mass * share, -s.speed / lever, lever)
    const bank = -sin(s.lean) * support * p.weight * mass
    let l =
      bank +
      drive(
        p.side,
        (steer * mass * share - bank) * p.l.side,
        (-s.turn * p.l.attach[2] * p.l.side) / lever,
        lever,
      ) *
        p.l.side
    // Friction disc in the deck plane. No traction in flight.
    const n = mass * support * p.weight
    const grip = min(1, (sim.body.contact.mu * n) / max(1e-10, hypot(f, l)))
    f *= grip
    l *= grip
    p.l.force = [l, n, f]
    thrust += f
    lateral += l
  }
  if (path) {
    // A preferred line, no rail. Paired paw forces share one friction
    // budget. External momentum survives the next step, even in flight.
    s.vx += ((d * thrust + c * lateral) * dt) / mass
    s.vz += ((c * thrust - d * lateral) * dt) / mass
    s.x += s.vx * dt
    s.z += s.vz * dt
    const v = s.vx * d + s.vz * c
    const ref = path.at(s.distance)
    const along = (s.x - ref.x) * d + (s.z - ref.z) * c
    s.distance += clamp(along, -4 * dt, 5 * dt)
    const point = path.at(s.distance)
    s.turn = wrap(point.yaw - s.yaw) / dt
    s.yaw = point.yaw
    s.speed = max(0, v)
    if (running < 1)
      for (const p of paws) {
        const x = p.root[0],
          z = p.root[2]
        p.x += (1 - running) * (s.x + cos(s.yaw) * x + sin(s.yaw) * z - p.x)
        p.z += (1 - running) * (s.z - sin(s.yaw) * x + cos(s.yaw) * z - p.z)
      }
  } else {
    s.vx += ((d * thrust + c * lateral) * dt) / mass
    s.vz += ((c * thrust - d * lateral) * dt) / mass
    s.x += s.vx * dt
    s.z += s.vz * dt
    s.speed = hypot(s.vx, s.vz)
    const delta = s.speed > 0.08 ? wrap(atan2(s.vx, s.vz) - s.yaw) : 0
    s.turn += (delta / dt - s.turn) * 0.12
    s.yaw += delta
  }
  s.vy += (support * normal - g) * dt
  sim.trunk.vy = s.vy
  sim.trunk.y += s.vy * dt
  // Roll and support share a time scale. A larger dog takes longer to
  // bank and the inside hip must not outrun a paw that is still loaded.
  const rollLimit = 3.02 / Math.sqrt(scale)
  s.rollRate = clamp(((clamp(-atan2(steer, g), -0.48, 0.48) - s.lean) * 0.11) / dt, -rollLimit, rollLimit)
  s.lean += s.rollRate * dt
  s.head += (look - s.head) * 0.09
  s.nod += (-0.205 - 0.122 * prepare - 0.009 * forward - s.nod) * 0.11
  sim.trunk.roll = s.lean
  sim.trunk.pitch = 0.015 - 0.085 * running * sin(tau * (s.phase + 0.03)) + 0.004 * forward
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
    const target = toTrunk(sim.trunk, [dx * c - dz * d, p.padHeight + p.lift, dx * d + dz * c])
    const angle = atan2(target[2] - l.attach[2], l.attach[1] - target[1])
    // Unfold the carpus before landing and let the hock extend on kick-back.
    const end =
      angle +
      (l.fore
        ? 0.125 - 10 * (p.lift / scale) * (1 - p.u)
        : 0.35 + (p.lift / scale) * (2.8 - 9 / (1 + exp(24 * (p.u - 0.335)))))
    const fit = limbIK(l, target, end, { wide: false, fine: true })
    p.error = fit.error
    for (const j of [...l.joints, l.ab]) j.angle = fit.angles[j.name]
  }
  sim.neck.angle = sim.neck.rest + s.nod + 0.048 * s.extension + 0.5 * sim.trunk.pitch
  sim.yaw.angle = s.head
  sim.jaw =
    0.16 + 0.046 * sin(s.t * 10) + (s.event?.kind === 'clue' ? 0.22 * exp(-((s.t - s.event.time) * 6)) : 0)
  sim.updateBoneFrames()
  // Partly counter-roll the skull on a bend and stabilise the muzzle as
  // the neck reaches forward. This frame also carries eyes and message.
  const { x, y, z } = sim.headFrame
  const roll = -0.5 * s.lean,
    pitch = 0.15 - 0.045 * s.tuck
  for (let i = 0; i < 3; i++) {
    const up = y[i] * cos(roll) - x[i] * sin(roll)
    x[i] = x[i] * cos(roll) + y[i] * sin(roll)
    y[i] = up * cos(pitch) - z[i] * sin(pitch)
    z[i] = up * sin(pitch) + z[i] * cos(pitch)
  }
  for (const f of sim.fat) sim.trunkPoint(f.at.p, f.p)
}

export function makeRun({ gate, direction = 1, laps = 2, cue = 'none', beat = tau - 0.38 }) {
  const body = createClaudioBody({ settle: 0 }),
    sim = body.sim
  const paws = sim.limbs.map((l) => ({
    ...rotaryLeg(l, direction),
    padHeight: (l.fore ? CLAUDIO.fore : CLAUDIO.hind).pad.radii[1] + 0.00035,
    fore: pawDrive(sim, l.joints[0]),
    side: pawDrive(sim, l.ab),
  }))
  const options = { direction, laps, cue, beat, gate }
  const s = {
    scale,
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
    rollRate: 0,
    nod: 0,
    head: 0,
    arc: 0,
    phase: 0.18,
    event: null,
  }
  sim.trunk.y = 0.307 * scale
  function tick(goal, props = []) {
    if (!s.t) s.z = goal.z + direction * 1.36
    if (s.mode === 'gone') return
    advance(s, paws, sim, goal, props, options)
    articulate(s, paws, sim)
  }
  function stride(at, speed, look, nose = 0,offset=0) {
    if (s.distance == null) Object.assign(s, at(0), { distance: 0 })
    const ahead = at(s.distance + 0.18)
    const bend = wrap(ahead.yaw - s.yaw) / 0.18
    const c = cos(s.yaw),
      d = sin(s.yaw),
      ref = at(s.distance)
    s.lateralSpeed=s.vx*c-s.vz*d
    const cross = (s.x - ref.x) * c - (s.z - ref.z) * d - offset
    const forward = clamp((speed - s.vx * d - s.vz * c) * 9, -7, 5)
    const steer = clamp(bend * s.speed ** 2 - 28 * cross - 8 * (s.vx * c - s.vz * d), -5, 5)
    advance(s, paws, sim, null, null, options, { at, forward, steer, look, prepare: nose })
  }
  return { body, sim, paws, s, tick, dt, stride, pose: () => articulate(s, paws, sim) }
}
