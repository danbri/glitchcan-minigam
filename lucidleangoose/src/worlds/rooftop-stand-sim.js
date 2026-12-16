// Rooftop stand: Crumble, the giant ape, perched on the pyramid of One Canada Square; Squibb, the dragon, making
// attack runs at him; herring gulls circling the tower. The whole scene as a simulation with no drawing (Node tests
// and benches run it; worlds/rooftop-stand.js draws it in #moglob). Nothing here is keyed in time: every limb moves
// by muscles toward goals (whole-body.js on anatomy.js), Squibb flies on lift, drag and the beat (flyer.js), the
// gulls on the boids rules (flock.js); the minds choose the goals from what they perceive, predict and remember.
// The bodies meet in a contact layer (contact.js, with heights). Frame metres: the Docklands frame (x east, z south,
// y above ODN; One Canada Square at the origin). Design and numbers: docs/rooftop-stand-20261215.md.

import { createAnatomy } from '../engine/characters/anatomy.js'
import { withAbduction, createWholeBody, limbIK, toTrunk, hull, supportMargin, minJerk } from '../engine/characters/whole-body.js'
import { createFlyer, autopilot, stepFlyer, steer, hitFlyer, attitude } from '../engine/characters/flyer.js'
// Squibb's wing from his model (mass, centre of mass, inertia, the lift's arm): his body pitches by the model
import { SQUIBB_FLYER as SQUIBB_WING } from './squibb-wing.js'
import { createFlock, GULL, rng } from '../engine/flock.js'
import { createContactWorld, StaticField } from '../engine/contact.js'
import { crumbleBody } from './crumble-c-body.js'
import { OCS_ROOF, roofHolds, roofDistance, roofNormal, roofHeight, toRoof } from './ocs-roof.js'

const { sin, cos, atan2, hypot, max, min, abs, exp, sqrt, PI, floor } = Math
const clamp = (x, a, b) => max(a, min(b, x))
const wrap = (a) => atan2(sin(a), cos(a))
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const len3 = (a) => hypot(a[0], a[1], a[2])

/** The places Squibb goes to when hurt (frame metres: roofs of the Docklands extract, public/london/map.json). */
export const REFUGES = Object.freeze([
  // the Citigroup tower, 25 Canada Square (the 199.5 m rows round 141, -63; roof 203.3 m)
  Object.freeze({ name: '25 Canada Square', at: Object.freeze([141, 203.3, -63]) }),
  // 8 Canada Square (the 200 m row at 108, 96; roof 203.8 m)
  Object.freeze({ name: '8 Canada Square', at: Object.freeze([108, 203.8, 96]) }),
])

/**
 * The wind at a height (m/s, frame axes): a power law from 10 m (exponent 0.2, open water and low roofs: about 1.9
 * times the 10 m wind at 235 m) from a bearing (degrees the wind comes from, clockwise from north), with gusts (an
 * Ornstein-Uhlenbeck process, 15 % turbulence intensity, 4 s), and the air rising on the windward face of the tower.
 */
export function createWind({ speed10 = 5, from = 240, seed = 3 } = {}, roof = OCS_ROOF) {
  const r = rng(seed)
  const g = [0, 0, 0]
  const b = (from * PI) / 180
  // the direction the air goes: from the bearing, so toward bearing + 180 (x east = sin, z south = -cos)
  const dir = [-sin(b), 0, cos(b)]
  const w = {
    speed10,
    from,
    gust: g,
    step(dt) {
      for (let k = 0; k < 3; k++) {
        const n = (r() + r() + r() - 1.5) * 2
        g[k] += -g[k] * (dt / 4) + 0.15 * sqrt((2 * dt) / 4) * n * (k === 1 ? 0.4 : 1)
      }
    },
    at(x, y, z, out = [0, 0, 0]) {
      const u = w.speed10 * (max(y, 10) / 10) ** 0.2
      out[0] = dir[0] * u * (1 + g[0])
      out[1] = u * g[1] * 0.5
      out[2] = dir[2] * u * (1 + g[2])
      // the windward face: air forced up the tower (within 40 m of it, up to about half the wind's speed)
      const d = roofDistance(roof, x, y, z)
      if (d < 40 && y < roof.apex + 30) {
        const n = roofNormal(roof, x, min(y, roof.base - 2), z)
        const facing = -(n[0] * dir[0] + n[2] * dir[2])
        if (facing > 0) out[1] += 0.5 * u * facing * (1 - d / 40)
      }
      return out
    },
  }
  return w
}

// ---- Crumble on the roof -------------------------------------------------------------------------------------

// He crouches on one face of the pyramid, PERCH metres behind the apex in plan, facing over it: his hands on the
// cladding lines of the two faces either side of the apex (the tip between his arms, in front of his chest), his
// feet on the lines of the face behind him. His frame's origin orbits the apex as he turns (rotateFrame), so he is
// always behind the apex from where he looks. Measured (docs section 14): PERCH 4.5, holds about 15.5 m over the
// pyramid's foot and a trunk 7 m over them put the trunk 2 m under the apex and 4 m off its axis with all four limbs
// holding 91 % of the time; with the hands on the apex itself and the feet far down the face, the hind limbs (7.7 m)
// could not reach and he regripped 20 times a minute.
const PERCH = 4.5
// Where each hand and foot would rest in his frame (+z forward, the apex at [0, PERCH]), for the grip planner
const NOMINAL = { foreL: [4.3, 4.4], foreR: [-4.3, 4.4], hindL: [2.5, -3.0], hindR: [-2.5, -3.0] }
// his trunk's height over the mean of his holds, crouched (the body's standing height is 8.8 m)
const CLING = 7
const ARM = 10.67

function createApe(roof, { yaw = 0, hold = 15.5, body: base = crumbleBody, soft = null } = {}) {
  const body = withAbduction(base)
  const sim = createAnatomy(body, soft ? { soft } : undefined)
  const wb = createWholeBody(sim, { shiftPeriod: 1.4, stand: CLING })
  const origin = [roof.centre[0] - PERCH * sin(yaw), roof.base + hold, roof.centre[1] - PERCH * cos(yaw)]
  const ape = { sim, wb, body, origin, yaw, holds: {}, plan: {}, regrip: null, swing: null, label: 'Holding on', roar: 0, scorched: 0, pain: 0 }
  // frame <-> his frame
  ape.toLocal = (p) => {
    const dx = p[0] - origin[0],
      dz = p[2] - origin[2]
    const c = cos(ape.yaw),
      s = sin(ape.yaw)
    return [dx * c - dz * s, p[1] - origin[1], dx * s + dz * c]
  }
  ape.toFrame = (q) => {
    const c = cos(ape.yaw),
      s = sin(ape.yaw)
    return [origin[0] + q[0] * c + q[2] * s, origin[1] + q[1], origin[2] - q[0] * s + q[2] * c]
  }
  // the cladding's level lines round his level (`hold` m over the pyramid's foot)
  ape.candidates = roofHolds(roof, { from: hold - 3.6, to: hold + 2.8, step: 1.1 })
  // the roof's top under a point of his frame (a free hand or foot that comes down meets the pyramid)
  wb.goals.surface = (x, z) => {
    const p = ape.toFrame([x, 0, z])
    return roofHeight(roof, p[0], p[2]) - origin[1]
  }
  return ape
}

// The grip planner: for each limb the roof hold nearest its nominal place (in his frame as he faces now), each hold
// used once, no two within 1.6 m; a hold's cost is its distance from the nominal place and its height off his level.
function planHolds(ape, only = null) {
  const used = Object.entries(ape.holds)
    .filter(([n]) => n !== only)
    .map(([, h]) => h)
  const out = {}
  for (const name of only ? [only] : Object.keys(NOMINAL)) {
    const [nx, nz] = NOMINAL[name]
    let best = null,
      cost = Infinity
    for (const c of ape.candidates) {
      if (used.some((u) => hypot(u.p[0] - c.p[0], u.p[2] - c.p[2]) < 1.6)) continue
      const q = ape.toLocal(c.p)
      const k = (q[0] - nx) ** 2 + (q[2] - nz) ** 2 + 2 * q[1] * q[1]
      if (k < cost) (cost = k), (best = c)
    }
    if (best) {
      out[name] = best
      used.push(best)
    }
  }
  return out
}

// ---- Squibb's pilot ------------------------------------------------------------------------------------------

const PILOT_STATES = ['hold', 'setup', 'dive', 'break', 'extend', 'tumble', 'recover', 'flee', 'return', 'held']

/**
 * The scene. options: roof (ocs-roof.js), seed, aggression (0..1: how close Squibb presses, how soon he comes back),
 * gulls (the flock's size), wind ({ speed10, from }), sun ([x, y, z] toward the sun: he comes out of it), body and soft
 * (Crumble's anatomy and soft tissue: the page passes crumble.json's, which its skin is drawn on).
 */
export function createRooftopStand({ roof = OCS_ROOF, seed = 1, aggression = 0.6, gulls = 24, wind: windOptions = {}, sun = [0.5, 0.45, -0.74], body = crumbleBody, soft = null } = {}) {
  const random = rng(seed)
  const wind = createWind({ seed: seed + 11, ...windOptions }, roof)
  const ape = createApe(roof, { yaw: 0, body, soft })
  const squibb = createFlyer(SQUIBB_WING, [roof.centre[0] + 160, roof.apex + 30, roof.centre[1] + 40], [0, 0, -24])
  const flock = createFlock({
    count: gulls,
    species: GULL,
    seed: seed + 5,
    at: [roof.centre[0] - 30, roof.apex + 8, roof.centre[1] - 30],
    spread: 30,
    goal: { centre: [roof.centre[0], roof.apex + 6, roof.centre[1]], radius: 48, height: 18, turn: 1 },
    avoid: (x, y, z) => roofDistance(roof, x, y, z) - apeDistance(x, y, z),
    avoidNormal: (x, y, z, o) => roofNormal(roof, x, y, z, o),
    wind: (x, y, z, o) => wind.at(x, y, z, o),
  })
  const contact = createContactWorld({ statics: new StaticField(), nearRadius: 1e6 })
  const scene = {
    roof,
    ape,
    squibb,
    flock,
    wind,
    contact,
    aggression,
    sun,
    time: 0,
    paused: false,
    pilot: { state: 'hold', timer: 6, bearing: 0, side: 1, fire: 0, envelope: 12, judge: 0, closest: Infinity, refuge: null, runs: 0, memory: new Float32Array(8), aim: [0, 0, 0] },
    mind: { action: 'watch', timer: 0, track: null, lead: 0.05, bearings: new Float32Array(8), swats: 0, hits: 0, grabs: 0, roars: 0, bats: 0, misses: 0, last: null },
    scorch: [],
    log: [],
    events: [],
    stats: { ape: 0, squibb: 0, flock: 0, contact: 0, minds: 0, crashes: 0, minClear: Infinity },
  }
  // the gulls keep off him too: his body as a sphere of 5.5 m round the trunk (it was 9 m, and with the flock's
  // margin no gull came within 17 m of a hand)
  function apeDistance(x, y, z) {
    const t = ape.toFrame([ape.sim.trunk.x, ape.sim.trunk.y, ape.sim.trunk.z])
    return max(0, 5.5 - hypot(x - t[0], y - t[1], z - t[2]))
  }
  // mobbing: herring gulls mob an intruder at their roost - now and then, while the dragon is away, a calm gull
  // makes a pass at his head (flock.seek: a point 3 m over it and 4 m to one side), and leaves after it or 6 s
  const mob = { bird: -1, timer: 6, age: 0, side: 1 }
  function mobStep(dt) {
    const away = scene.pilot.state === 'hold' || scene.pilot.state === 'flee' || scene.pilot.state === 'extend'
    const head = ape.toFrame(ape.sim.headFrame.origin)
    if (mob.bird >= 0) {
      const i = mob.bird
      mob.age += dt
      const at = [head[0] + 4 * mob.side * cos(ape.yaw), head[1] + 3, head[2] - 4 * mob.side * sin(ape.yaw)]
      flock.seek[i * 3] = at[0]
      flock.seek[i * 3 + 1] = at[1]
      flock.seek[i * 3 + 2] = at[2]
      const d = hypot(flock.p[i * 3] - at[0], flock.p[i * 3 + 1] - at[1], flock.p[i * 3 + 2] - at[2])
      if (d < 3 || mob.age > 6 || !away || flock.tumble[i] > 0) {
        flock.seek[i * 3] = NaN
        mob.bird = -1
        mob.timer = 4 + 10 * random()
      }
      return
    }
    mob.timer -= dt
    if (mob.timer > 0 || !away) return
    let best = -1
    for (let i = 0; i < flock.n; i++) if (flock.alarm[i] < 0.1 && flock.tumble[i] <= 0 && (best < 0 || random() < 0.3)) best = i
    if (best < 0) return
    mob.bird = best
    mob.age = 0
    mob.side = random() < 0.5 ? -1 : 1
    note('mob', { gull: best })
  }
  function note(kind, data = {}) {
    const e = { t: Math.round(scene.time * 100) / 100, kind, ...data }
    scene.events.push(e)
    if (scene.events.length > 40) scene.events.shift()
    for (const f of listeners) f(e)
  }
  const listeners = new Set()

  // --- contact bodies: Squibb (his body and wings as circles at his height), Crumble's trunk and hands, the gulls
  const squibbBody = contact.add({ id: 'squibb', kind: 'dragon', mass: SQUIBB_WING.mass, height: 3, parts: [[0, 4.5, 1.4, -1.2, 1.2], [0, 0, 1.8, -1.4, 1.4], [0, -4.5, 1.1, -0.9, 0.9], [4.5, 0, 2.6, -0.5, 0.5], [-4.5, 0, 2.6, -0.5, 0.5]], statics: false })
  const apeBody = contact.add({ id: 'crumble', kind: 'crumble', mass: 4e5, kinematic: true, parts: [[0, 2.0, 3.8, -3.2, 3.6], [0, -2.2, 3.4, -3.0, 3.0]], statics: false })
  const hands = ['foreL', 'foreR'].map((name) => ({ name, body: contact.add({ id: 'hand-' + name, kind: 'hand', mass: 2e4, kinematic: true, parts: [[0, 0, 1.2, -1.2, 1.2]], statics: false }), v: [0, 0, 0], last: null }))
  const gullBodies = []
  for (let i = 0; i < flock.n; i++) gullBodies.push(contact.add({ id: 'gull' + i, kind: 'gull', mass: 1.1, parts: [[0, 0, 0.7, -0.3, 0.3]], statics: false }))

  // --- Crumble: settle on his first holds
  function setHolds(plan) {
    for (const [name, h] of Object.entries(plan)) ape.holds[name] = h
    refreshHolds()
  }
  // a hold is a level joint of the cladding: a hand or foot that has landed on it holds where it landed along it
  // (its grip's anchor), at the joint's height; one still on its way aims at the planned point
  function refreshHolds() {
    for (const [name, h] of Object.entries(ape.holds)) {
      const q = ape.toLocal(h.p)
      const l = ape.sim.limb(name)
      ape.wb.goals.holds[name] = l.contact && !ape.wb.goals.reach[name] ? [l.contact[0], q[1], l.contact[1]] : q
    }
  }
  setHolds(planHolds(ape))
  // start on his holds: the grips put on them, then a few seconds to settle his weight over them
  ape.wb.settle(2)

  // --- Crumble's mind: perception (late and noisy), a filter, prediction, utility choices, memory
  const SEE_LATE = 0.12
  const seen = []
  function perceive(dt) {
    seen.push({ t: scene.time, p: squibb.p.slice() })
    while (seen.length > 2 && scene.time - seen[1].t > SEE_LATE) seen.shift()
    const o = seen[0]
    const noise = 0.4
    const z = [o.p[0] + (random() - 0.5) * noise, o.p[1] + (random() - 0.5) * noise, o.p[2] + (random() - 0.5) * noise]
    const m = scene.mind
    if (!m.track) m.track = { p: z.slice(), v: [0, 0, 0], a: [0, 0, 0] }
    const tr = m.track
    // an alpha-beta-gamma filter (the age of the view is made up by predicting it forward)
    const alpha = 0.35,
      beta = 0.05,
      gamma = 0.002
    for (let k = 0; k < 3; k++) {
      const pred = tr.p[k] + tr.v[k] * dt + 0.5 * tr.a[k] * dt * dt
      const r = z[k] - pred
      tr.p[k] = pred + alpha * r
      tr.v[k] = tr.v[k] + tr.a[k] * dt + (beta / dt) * r
      tr.a[k] = clamp(tr.a[k] + ((2 * gamma) / (dt * dt)) * r, -15, 15)
      tr.a[k] *= 0.95
    }
    return tr
  }
  // where the tracked dragon will be in t seconds (the view's age added)
  function predict(tr, t) {
    const u = t + SEE_LATE
    return [0, 1, 2].map((k) => tr.p[k] + tr.v[k] * u + 0.5 * tr.a[k] * u * u * 0.5)
  }
  const shoulderOf = (name) => {
    const l = ape.sim.limb(name)
    return ape.toFrame(ape.sim.trunkPoint(l.attach))
  }
  const handOf = (name) => ape.toFrame(ape.wb.endOf(name))
  // the earliest moment (0.2 .. 1.4 s) a hand can be where the dragon will be: within 0.95 of the arm from the
  // shoulder, and the hand's travel time (0.32 s plus the way at 26 m/s: Froude-scaled, docs section 3) no longer
  // than the wait
  function intercept(tr, name) {
    const sh = shoulderOf(name)
    const hand = handOf(name)
    for (let t = 0.2; t <= 1.4; t += 0.05) {
      const p = predict(tr, t + scene.mind.lead)
      const r = sub3(p, sh)
      const d = len3(r)
      // the hand meets him if he passes within the arm plus the hand's and his body's radii (1.2 + 1.8 m): the
      // goal is the point of the reach nearest to him
      if (d > ARM + 3) continue
      const q = d < 0.95 * ARM ? p : r.map((x, k) => sh[k] + (x * 0.95 * ARM) / d)
      // the reach must stay above the roof's faces
      if (q[1] < roofHeight(roof, q[0], q[2]) + 1.5) continue
      const travel = 0.32 + len3(sub3(q, hand)) / 26
      if (travel <= t + 0.05) return { t, point: q, travel }
    }
    return null
  }
  // a gull to bat: the first bird whose place a moment ahead (0.2 .. 0.9 s, its velocity held) is within 0.9 of the
  // arm and above the roof, at a time the hand can be there (0.22 s plus the way at 26 m/s) - an interception, as
  // the swat's; a gull seen only where it is now has gone by the time the hand arrives (8 to 15 m misses)
  function gullIntercept(name) {
    const sh = shoulderOf(name),
      hand = handOf(name)
    let best = null
    for (let i = 0; i < flock.n; i++) {
      if (flock.tumble[i] > 0) continue
      const x = flock.p[i * 3] - sh[0], y = flock.p[i * 3 + 1] - sh[1], z = flock.p[i * 3 + 2] - sh[2]
      if (x * x + y * y + z * z > (ARM + 15) ** 2) continue
      for (let t = 0.2; t <= 0.9; t += 0.05) {
        const q = [0, 1, 2].map((k) => flock.p[i * 3 + k] + flock.v[i * 3 + k] * t)
        if (len3(sub3(q, sh)) > 0.9 * ARM || q[1] < roofHeight(roof, q[0], q[2]) + 2) continue
        const travel = 0.22 + len3(sub3(q, hand)) / 26
        if (travel <= t && (!best || t < best.t)) best = { gull: i, point: q, t }
        if (travel <= t) break
      }
    }
    return best
  }
  const sector = (p) => {
    const b = atan2(p[0] - roof.centre[0], -(p[2] - roof.centre[1]))
    return ((floor(((b + 2 * PI) % (2 * PI)) / (PI / 4)) % 8) + 8) % 8
  }

  function swing(name, point, time, kind, gull = -1) {
    // a guard held by the other hand is let go (that hand goes back to its hold)
    if (ape.swing?.kind === 'ready' && ape.swing.name !== name) delete ape.wb.goals.reach[ape.swing.name]
    ape.swing = { name, point, time, kind, gull, age: 0, until: time + 0.45, closest: Infinity, closestAt: 0, hit: false }
    ape.wb.goals.reach[name] = { point: ape.toLocal(point), time, wait: 0.25, whip: kind === 'ready' ? 0 : 1, ...armShape(kind, 0) }
    ape.label = kind === 'grab' ? 'Grabbing' : kind === 'gull' ? 'Batting a gull' : kind === 'ready' ? 'On guard' : 'Swatting'
    if (kind === 'swat') scene.mind.swats++
    if (kind !== 'ready') note(kind === 'gull' ? 'bat-swing' : kind, { hand: name })
  }
  // the arm's shape as a goal of the strike (whole-body reach.bend, reach.wrist): never a locked, straight arm. A
  // guard is held bent (elbow 1.0 rad, the wrist a little back); a swat or a gull bat winds up (elbow 1.1 rad, wrist
  // cocked back 0.55 rad) and opens toward the planned moment of contact (s = age / time) to a strike with the elbow
  // still bent 0.55 rad and the wrist snapped forward 0.35 rad; a grab reaches with the hand open, then closes.
  // The servos and muscles do the moving; only the goal's shape changes (docs/rooftop-stand-20261215.md, section 14)
  function armShape(kind, s) {
    if (kind === 'ready') return { bend: 1.0, wrist: -0.3 }
    const k = minJerk(s)
    if (kind === 'grab') return { bend: 0.9 - 0.4 * k, wrist: -0.4 + 0.9 * k }
    return { bend: 1.1 - 0.55 * k, wrist: -0.55 + 0.9 * k }
  }
  function endSwing() {
    const s = ape.swing
    if (!s) return
    if (s.kind === 'swat' && !s.hit) {
      scene.mind.misses++
      // learning from the miss: was the hand late (the dragon passed before the hand got there) or early
      const late = s.closestAt > s.time
      scene.mind.lead = clamp(scene.mind.lead + (late ? 0.03 : -0.03), -0.15, 0.3)
      note('miss', { by_m: Math.round(s.closest * 10) / 10 })
    }
    delete ape.wb.goals.reach[s.name]
    ape.swing = null
    ape.label = 'Holding on'
  }

  function apeMind(dt) {
    const m = scene.mind
    const tr = perceive(dt)
    m.timer -= dt
    const head = ape.toFrame(ape.sim.headFrame.origin)
    const toDragon = sub3(tr.p, head)
    const dist = len3(toDragon)
    const bearing = atan2(toDragon[0], toDragon[2])
    // memory: the bearings the dives came from
    if (scene.pilot.state === 'dive' && m.last !== scene.pilot.runs) {
      m.last = scene.pilot.runs
      m.bearings[sector(tr.p)] += 1
    }
    for (let i = 0; i < 8; i++) m.bearings[i] *= exp(-dt / 120)
    // on guard: one hand off its hold, up between him and the diving dragon (0.7 of the arm towards where the dragon
    // will be in 0.6 s), so that the strike that follows is short; held while the dive lasts, and the choice of
    // a strike is made again each moment (a swat or grab replaces the guard)
    if (ape.swing?.kind === 'ready') {
      const s = ape.swing
      s.age += dt
      if (scene.pilot.state !== 'dive' || dist > 120 || squibb.stunned > 0) endSwing()
      else {
        const sh = shoulderOf(s.name)
        const r = sub3(predict(tr, 0.6), sh)
        const l = len3(r) || 1
        ape.wb.goals.reach[s.name].point = ape.toLocal(r.map((x, k) => sh[k] + (x * 0.7 * ARM) / l))
      }
    }
    // the swing in hand runs to its end
    if (ape.swing && ape.swing.kind !== 'ready') {
      const s = ape.swing
      s.age += dt
      const hd = len3(sub3(handOf(s.name), squibb.p))
      if (hd < s.closest) (s.closest = hd), (s.closestAt = s.age)
      // a swat follows the dragon as it comes, and past the planned moment it sweeps after him: the goal is his
      // predicted place, or the point of the arm's reach nearest to it when he is out of reach (no keyed path)
      if (s.kind !== 'gull') {
        const q = predict(tr, max(0.08, s.time - s.age + m.lead))
        const sh = shoulderOf(s.name)
        const r = sub3(q, sh)
        const l = len3(r)
        const at = l < 0.95 * ARM ? q : r.map((x, k) => sh[k] + (x * 0.95 * ARM) / l)
        ape.wb.goals.reach[s.name].point = ape.toLocal(at)
      } else if (s.gull >= 0) {
        // a bat follows the gull as it dodges: its place a moment ahead (the gull sees the hand and turns)
        const i = s.gull,
          u = max(0.05, s.time - s.age)
        ape.wb.goals.reach[s.name].point = ape.toLocal([0, 1, 2].map((k) => flock.p[i * 3 + k] + flock.v[i * 3 + k] * u))
      }
      Object.assign(ape.wb.goals.reach[s.name], armShape(s.kind, s.age / s.time))
      if (s.age > s.until || s.hit) endSwing()
      return
    }
    if (ape.regrip) return
    // utilities of the choices this moment
    const U = { watch: 0.2, swat: 0, grab: 0, roar: 0, brace: 0, gull: 0, regrip: 0, ready: 0 }
    const plans = {}
    const threat = scene.pilot.state === 'dive' || scene.pilot.state === 'setup' || scene.pilot.state === 'break'
    if (squibb.stunned <= 0 && scene.pilot.state !== 'held')
      for (const name of ['foreL', 'foreR']) {
        const c = intercept(tr, name)
        // he strikes at the last moment the hand can still be there: the shorter the forecast, the truer it is
        if (!c || c.t - c.travel > 0.12) continue
        const speed = len3(tr.v)
        const k = c.kind = speed < 16 && m.timer < 0 ? 'grab' : 'swat'
        const u = k === 'grab' ? 0.95 : 0.9 - 0.2 * c.t
        if (u > U[k]) (U[k] = u), (plans[k] = { name, ...c })
      }
    if (scene.pilot.fire > 0 && dist < 70 && !plans.swat) U.brace = 0.7
    // the guard: during a dive, the hand on the dragon's side (kept while it is up)
    if (scene.pilot.state === 'dive' && dist < 110 && dist > 20 && squibb.stunned <= 0) {
      const q = predict(tr, 0.6)
      const name = ape.swing?.kind === 'ready' ? ape.swing.name : len3(sub3(q, shoulderOf('foreL'))) < len3(sub3(q, shoulderOf('foreR'))) ? 'foreL' : 'foreR'
      ;(U.ready = 0.75), (plans.ready = { name })
    }
    if (m.roarWant > 0 && dist > 40) U.roar = 0.6
    if (!threat && dist > 60) {
      for (const name of ['foreL', 'foreR']) {
        const g = gullIntercept(name)
        if (g) (U.gull = 0.35), (plans.gull = { name, ...g })
      }
    }
    let best = 'watch'
    for (const k in U) if (U[k] > U[best]) best = k
    m.action = best
    if (best === 'ready') {
      if (ape.swing?.kind !== 'ready') {
        const sh = shoulderOf(plans.ready.name)
        const r = sub3(predict(tr, 0.6), sh)
        const l = len3(r) || 1
        swing(plans.ready.name, r.map((x, k) => sh[k] + (x * 0.7 * ARM) / l), 0.7, 'ready')
        ape.wb.goals.reach[plans.ready.name].wait = 0.6
      }
    } else if (ape.swing?.kind === 'ready' && best !== 'swat' && best !== 'grab') endSwing()
    if (best === 'swat' || best === 'grab') swing(plans[best].name, plans[best].point, max(0.3, plans[best].t * 0.85), best)
    else if (best === 'gull') {
      const g = plans.gull
      swing(g.name, g.point, max(0.25, g.t), 'gull', g.gull)
    } else if (best === 'roar') {
      m.roarWant = 0
      ape.roar = 1.6
      m.roars++
      ape.label = 'Roaring'
      flock.startle(head, 70, 1)
      note('roar')
    }
    // the posture for the choice: crouch and lean away under fire, rear up to roar, look at the dragon
    const g = ape.wb.goals
    const brace = best === 'brace' || (best === 'ready' && scene.pilot.fire > 0 && dist < 70) ? 1 : 0
    g.crouch += (0.5 * brace - g.crouch) * (1 - exp(-dt * 3))
    const away = brace ? [-sin(bearing - ape.yaw) * 0.8, -cos(bearing - ape.yaw) * 0.8] : [0, 0]
    g.lean[0] += (away[0] - g.lean[0]) * (1 - exp(-dt * 2))
    g.lean[1] += (away[1] - g.lean[1]) * (1 - exp(-dt * 2))
    if (brace) ape.label = 'Bracing'
    else if (ape.roar <= 0 && ape.label !== 'Holding on') ape.label = 'Holding on'
  }

  // turning: his yaw toward where the dragon is (or where the dives came from), slowly, all four limbs holding;
  // the holds stay where they are on the roof, so a turn pulls each limb off its nominal place and the planner
  // moves it, one limb at a time, when the others hold him with a margin
  function apeTurn(dt) {
    const m = scene.mind
    if (!m.track) return
    let want
    if (scene.pilot.state === 'hold' || scene.pilot.state === 'flee' || scene.pilot.state === 'extend') {
      // expect the next dive from where most came from
      let k = 0
      for (let i = 1; i < 8; i++) if (m.bearings[i] > m.bearings[k]) k = i
      const b = m.bearings[k] > 0.5 ? (k + 0.5) * (PI / 4) : atan2(m.track.p[0] - roof.centre[0], -(m.track.p[2] - roof.centre[1]))
      // bearing from north -> his yaw (rotation.y: +z forward; frame +z is south)
      want = atan2(sin(b), -cos(b))
    } else want = atan2(m.track.p[0] - roof.centre[0], m.track.p[2] - roof.centre[1])
    const allHold = !ape.swing && !ape.regrip && Object.keys(ape.wb.goals.reach).length === 0
    // he turns in steps: a turn starts when the dragon is more than 50 degrees off his heading and goes on until he
    // faces it within 10 (a body this size does not track a circling flyer: it repositions, then waits)
    const off = wrap(want - ape.yaw)
    if (!ape.turning && abs(off) > 0.87) (ape.turning = true), (ape.turnLeft = 0.6)
    if (ape.turning && (abs(off) < 0.17 || ape.turnLeft <= 0)) ape.turning = false
    // and he turns at most 35 degrees before his hands and feet are planted again on holds near their places
    const planted = Object.entries(ape.holds).every(([n, h]) => {
      const q = ape.toLocal(h.p)
      return hypot(q[0] - NOMINAL[n][0], q[2] - NOMINAL[n][1]) < 1.6
    })
    if (!allHold || !ape.turning || (!planted && ape.turnLeft < 0.6)) return
    ape.turnLeft -= abs(clamp(off, -0.3 * dt, 0.3 * dt))
    const d = clamp(off, -0.3 * dt, 0.3 * dt)
    rotateFrame(d)
    refreshHolds()
  }
  // the frame turns by d about the apex's vertical (he stays behind the apex as he faces round): world-fixed things
  // keep their place - his trunk's place and velocity, the contact anchors, the trunk's wanted place
  function rotateFrame(d) {
    const oldO = ape.origin.slice(),
      oldYaw = ape.yaw
    const world = (x, z) => {
      const c = cos(oldYaw),
        s = sin(oldYaw)
      return [oldO[0] + x * c + z * s, oldO[2] - x * s + z * c]
    }
    ape.yaw += d
    ape.origin[0] = roof.centre[0] - PERCH * sin(ape.yaw)
    ape.origin[2] = roof.centre[1] - PERCH * cos(ape.yaw)
    const c = cos(ape.yaw),
      s = sin(ape.yaw)
    const local = (X, Z) => {
      const dx = X - ape.origin[0],
        dz = Z - ape.origin[2]
      return [dx * c - dz * s, dx * s + dz * c]
    }
    const remap = (x, z) => local(...world(x, z))
    const t = ape.sim.trunk
    ;[t.x, t.z] = remap(t.x, t.z)
    const cd = cos(d),
      sd = sin(d)
    const vx = t.vx * cd - t.vz * sd,
      vz = t.vx * sd + t.vz * cd
    t.vx = vx
    t.vz = vz
    ape.sim.remapContacts(remap)
    const D = ape.wb.desired
    ;[D.x, D.z] = remap(D.x, D.z)
    refreshHolds()
  }
  // the grip planner's regrip: a limb whose hold is far from its nominal place moves to a better one
  function apeRegrip(dt) {
    if (ape.swing) return
    if (ape.regrip) {
      const r = ape.regrip
      r.age += dt
      const end = handOrFoot(r.name)
      const target = ape.toLocal(r.hold.p)
      const d = hypot(end[0] - target[0], end[2] - target[2])
      if ((d < 1.0 && r.age > 0.35) || r.age > 2.2) {
        ape.holds[r.name] = r.hold
        delete ape.wb.goals.reach[r.name]
        refreshHolds()
        ape.regrip = null
        note('regrip', { limb: r.name })
      } else ape.wb.goals.reach[r.name] = { point: [target[0], target[1] + ape.sim.limb(r.name).radius + 1.2 * max(0, 1 - r.age / 0.5), target[2]], time: 0.45, wait: 1.5 }
      return
    }
    // a hand or foot off its hold (it slipped, or he has just arrived) is put back on it; else the limb whose hold
    // is farthest from its place as he faces now moves to a better one
    for (const [name, h] of Object.entries(ape.holds)) {
      const q = ape.toLocal(h.p),
        e = handOrFoot(name)
      if (hypot(q[0] - e[0], q[2] - e[2]) > 2.0) {
        ape.regrip = { name, hold: h, age: 0 }
        ape.label = 'Shifting grip'
        return
      }
    }
    // of the limbs far from their places, the one whose lifting leaves the most margin under him; none while the
    // other three would not hold him with 0.5 m to spare (he waits, his weight shifting, until they would)
    let worst = null,
      most = 0.5
    const com = ape.wb.state.com
    for (const [name, h] of Object.entries(ape.holds)) {
      const q = ape.toLocal(h.p)
      const [nx, nz] = NOMINAL[name]
      if (hypot(q[0] - nx, q[2] - nz) < 1.6) continue
      const rest = Object.keys(ape.holds)
        .filter((n) => n !== name)
        .map((n) => [ape.wb.goals.holds[n][0], ape.wb.goals.holds[n][2]])
      const m = supportMargin(hull(rest), [com[0], com[2]])
      if (m > most) (most = m), (worst = name)
    }
    if (!worst) return
    const plan = planHolds(ape, worst)
    if (!plan[worst] || plan[worst] === ape.holds[worst]) return
    ape.regrip = { name: worst, hold: plan[worst], age: 0 }
    ape.label = 'Shifting grip'
  }
  const handOrFoot = (name) => ape.wb.endOf(name)

  // --- Squibb's pilot: a state machine whose choices (which way in, when to break, where to flee) come from
  // utilities and memory; the flying itself is the autopilot on the flyer's physics
  function pilotStep(dt) {
    const P = scene.pilot
    P.timer -= dt
    const head = ape.toFrame(ape.sim.headFrame.origin)
    const air = wind.at(squibb.p[0], squibb.p[1], squibb.p[2])
    const toHead = sub3(head, squibb.p)
    const dist = len3(toHead)
    let dir = [0, 0, 1],
      speed = 26,
      turn = 1.6
    P.fire = 0
    const centre = [roof.centre[0], roof.apex, roof.centre[1]]
    const go = (s, t = 0) => {
      if (P.state !== s) note('pilot', { state: s })
      P.state = s
      P.timer = t
    }
    if (P.state === 'dive' || P.state === 'break') P.closest = min(P.closest ?? Infinity, dist)
    // the envelope he keeps narrows again while he is not hit (faster with aggression)
    P.envelope = max(10, P.envelope - dt * 0.02 * (0.5 + scene.aggression))
    switch (P.state) {
      case 'hold': {
        // circle 150 m out, 40 m over the apex, waiting
        const r = sub3(squibb.p, centre)
        const d = hypot(r[0], r[2]) || 1
        const tang = [-r[2] / d, 0, r[0] / d]
        dir = [tang[0] + ((150 - d) / 150) * (r[0] / d), (centre[1] + 40 - squibb.p[1]) * 0.03, tang[2] + ((150 - d) / 150) * (r[2] / d)]
        speed = 24
        if (P.timer <= 0) {
          // choose the way in: out of the sun, from behind him, away from the bearings where he was hit
          let best = 0,
            score = -Infinity
          for (let i = 0; i < 12; i++) {
            const b = (i / 12) * 2 * PI
            const from = [sin(b), 0, -cos(b)]
            const sunU = from[0] * sun[0] + from[2] * sun[2]
            const behind = -(sin(ape.yaw) * from[0] + cos(ape.yaw) * from[2])
            const hurt = P.memory[floor(i / 1.5) % 8]
            const u = 0.8 * sunU + 0.6 * behind - 1.2 * hurt + 0.3 * random()
            if (u > score) (score = u), (best = b)
          }
          P.bearing = best
          P.runs++
          // a few metres either way; now and then (more often when he is bold) he presses in too close: target fixation
          P.judge = (random() - 0.5) * 7 - (random() < 0.3 * scene.aggression ? 4 + 4 * random() : 0)
          P.closest = Infinity
          go('setup')
        }
        break
      }
      case 'setup': {
        // to the entry point: 190 m out on the chosen bearing, 55 m over the apex
        const e = [centre[0] + 190 * sin(P.bearing), centre[1] + 55, centre[2] - 190 * cos(P.bearing)]
        const d = sub3(e, squibb.p)
        dir = d
        speed = 30
        if (len3(d) < 40) go('dive')
        break
      }
      case 'dive': {
        // at his head, leading it a little, at the dive's speed; fire in the window
        P.aim = head
        dir = toHead
        speed = 44
        turn = 1.2
        const ahead = toHead.map((x) => x / dist)
        const vv = squibb.v.map((x) => x / (len3(squibb.v) || 1))
        const angle = Math.acos(clamp(ahead[0] * vv[0] + ahead[1] * vv[1] + ahead[2] * vv[2], -1, 1))
        if (dist < 75 && dist > P.envelope + 6 && angle < 0.35) P.fire = 1
        // break off where the swat cannot reach: the envelope he learnt, plus the way he covers in his turn
        const closing = max(0, (squibb.v[0] * ahead[0] + squibb.v[1] * ahead[1] + squibb.v[2] * ahead[2]))
        // (his judgement of it is not exact: a few metres either way each run)
        if (dist < P.envelope + P.judge + closing * (0.32 - 0.2 * scene.aggression)) {
          // to the side away from the nearer hand
          const left = len3(sub3(handOf('foreL'), squibb.p)),
            right = len3(sub3(handOf('foreR'), squibb.p))
          P.side = left < right ? -1 : 1
          go('break', 2.4)
        }
        break
      }
      case 'break': {
        const v = squibb.v
        const h = hypot(v[0], v[2]) || 1
        const side = [(-v[2] / h) * P.side, 0, (v[0] / h) * P.side]
        dir = [side[0] + v[0] / h * 0.6, 0.55, side[2] + v[2] / h * 0.6]
        speed = 34
        turn = 2.2
        if (P.timer <= 0) {
          note('pass', { closest_m: Math.round(P.closest * 10) / 10 })
          go('extend', 4 + 3 * random())
        }
        break
      }
      case 'extend': {
        const r = sub3(squibb.p, centre)
        dir = [r[0], (centre[1] + 45 - squibb.p[1]) * 0.08 * hypot(r[0], r[2]) / 60, r[2]]
        speed = 30
        if (P.timer <= 0 || hypot(r[0], r[2]) > 170) {
          const pause = (1 - scene.aggression) * 10 + 1.5
          scene.mind.roarWant = 1
          go(scene.aggression > 0.75 ? 'hold' : 'hold', pause)
        }
        break
      }
      case 'tumble':
        if (squibb.stunned <= 0) go('recover', 2.5)
        break
      case 'recover':
        dir = [squibb.v[0], 0.5 * hypot(squibb.v[0], squibb.v[2]), squibb.v[2]]
        speed = 26
        if (P.timer <= 0) {
          // flee to the refuge nearer to him, rest there, come back
          let best = REFUGES[0],
            far = -1
          for (const r of REFUGES) {
            const d = hypot(r.at[0] - squibb.p[0], r.at[2] - squibb.p[2])
            if (-d > far || far < 0) (far = -d), (best = r)
          }
          P.refuge = best
          go('flee', 10 + 14 * (1 - scene.aggression))
          note('flee', { to: best.name })
        }
        break
      case 'flee': {
        // circle over the refuge's roof, 25 m up
        const c = [P.refuge.at[0], P.refuge.at[1] + 25, P.refuge.at[2]]
        const r = sub3(squibb.p, c)
        const d = hypot(r[0], r[2]) || 1
        dir = d > 70 ? sub3(c, squibb.p) : [-r[2] / d + ((40 - d) / 40) * (r[0] / d), (c[1] - squibb.p[1]) * 0.05, r[0] / d + ((40 - d) / 40) * (r[2] / d)]
        speed = 22
        if (P.timer <= 0) go('hold', 2)
        break
      }
      case 'held':
        return
    }
    // the building: a look-ahead along the path; within the margin, the way out along the distance field
    // (and his body: a sphere of 12 m round the trunk, his half span added; the pass is meant to go by him, not through him)
    const trunk = ape.toFrame([ape.sim.trunk.x, ape.sim.trunk.y, ape.sim.trunk.z])
    const clearance = (q) => min(roofDistance(roof, ...q), len3(sub3(q, trunk)) - 12)
    let worst = Infinity,
      n = null
    for (let t = 0.4; t <= 3; t += 0.4) {
      const q = [squibb.p[0] + squibb.v[0] * t, squibb.p[1] + squibb.v[1] * t, squibb.p[2] + squibb.v[2] * t]
      const d = clearance(q) / t
      if (d < worst) (worst = d), (n = q)
    }
    if (worst < 8) {
      const nn = roofDistance(roof, ...n) < len3(sub3(n, trunk)) - 12 ? roofNormal(roof, ...n) : sub3(n, trunk).map((x) => x / (len3(sub3(n, trunk)) || 1))
      const k = clamp((8 - worst) / 8, 0, 1)
      const dl = len3(dir) || 1
      dir = [dir[0] / dl + 2.5 * k * nn[0], dir[1] / dl + 2.5 * k * (nn[1] + 0.6), dir[2] / dl + 2.5 * k * nn[2]]
      turn = max(turn, 2.4)
    }
    const want = steer(squibb, dir, speed, { turn, wind: air })
    P.control = autopilot(squibb, want, air)
  }

  // --- the contact layer: write the bodies, step, read the events
  function contactStep(dt) {
    const att = attitude(squibb)
    squibbBody.x = squibb.p[0]
    squibbBody.y = squibb.p[1]
    squibbBody.z = squibb.p[2]
    squibbBody.yaw = att.yaw
    squibbBody.vx = squibb.v[0]
    squibbBody.vz = squibb.v[2]
    const t = ape.toFrame([ape.sim.trunk.x, ape.sim.trunk.y, ape.sim.trunk.z])
    apeBody.x = t[0]
    apeBody.y = t[1]
    apeBody.z = t[2]
    apeBody.yaw = ape.yaw
    for (const h of hands) {
      const p = handOf(h.name)
      if (h.last) for (let k = 0; k < 3; k++) h.v[k] = (p[k] - h.last[k]) / dt
      h.last = p
      h.body.x = p[0]
      h.body.y = p[1]
      h.body.z = p[2]
      h.body.vx = h.v[0]
      h.body.vz = h.v[2]
    }
    for (let i = 0; i < flock.n; i++) {
      const b = gullBodies[i]
      b.x = flock.p[i * 3]
      b.y = flock.p[i * 3 + 1]
      b.z = flock.p[i * 3 + 2]
      b.vx = flock.v[i * 3]
      b.vz = flock.v[i * 3 + 2]
    }
    const events = contact.step(dt)
    // the dragon's correction (it is pushed out of a hand or his body); the gulls' too
    squibb.p[0] = squibbBody.x
    squibb.p[2] = squibbBody.z
    for (let i = 0; i < flock.n; i++) {
      flock.p[i * 3] = gullBodies[i].x
      flock.p[i * 3 + 2] = gullBodies[i].z
    }
    for (const ev of events) {
      const ids = [ev.a, ev.b]
      const hand = hands.find((h) => ids.includes(h.body.id))
      if (hand && ids.includes('squibb')) onSwatHit(hand, ev)
      else if (hand) {
        const g = ids.find((id) => typeof id === 'string' && id.startsWith('gull'))
        if (g) onGullHit(hand, Number(g.slice(4)))
      } else if (ids.includes('squibb') && ids.includes('crumble')) note('ram', { speed: Math.round(ev.speed * 10) / 10 })
    }
  }
  function onSwatHit(hand, ev) {
    const s = ape.swing
    if (squibb.stunned > 0 || scene.pilot.state === 'held') return
    if (s?.kind === 'grab') {
      // the hand closes on him: held until he burns it
      scene.pilot.state = 'held'
      scene.pilot.heldBy = hand.name
      scene.pilot.timer = 1.4 + random()
      scene.mind.grabs++
      s.hit = true
      note('grab', { hand: hand.name })
      return
    }
    // a blow: the hand's velocity (its mass is twenty times his: he takes it nearly whole, e = 0.3) and a spin
    const rel = sub3(hand.v, squibb.v)
    const dv = rel.map((x) => x * 1.3 * (2e4 / (2e4 + SQUIBB_WING.mass)))
    const sp = len3(rel)
    hitFlyer(squibb, dv, [(random() - 0.5) * 2 * min(8, sp * 0.4), (random() - 0.5) * min(5, sp * 0.25)], 1.0 + min(1.5, sp / 20))
    scene.pilot.state = 'tumble'
    scene.pilot.memory[sector(squibb.p)] += 1
    scene.pilot.envelope = min(24, scene.pilot.envelope + 3)
    scene.mind.hits++
    if (s) s.hit = true
    ape.roar = 0
    scene.mind.roarWant = 1
    flock.startle(squibb.p, 60, 1)
    note('hit', { hand: hand.name, speed: Math.round(sp * 10) / 10 })
    void ev
  }
  function onGullHit(hand, i) {
    if (flock.tumble[i] > 0) return
    const dv = hand.v.map((x) => x * 0.8)
    flock.bat(i, dv, 1.2)
    flock.startle([flock.p[i * 3], flock.p[i * 3 + 1], flock.p[i * 3 + 2]], 30, 0.9)
    scene.mind.bats++
    note('gull', { hand: hand.name })
  }

  function step(dt) {
    if (scene.paused || !(dt > 0)) return scene
    dt = min(dt, 1 / 20)
    scene.time += dt
    wind.step(dt)
    let t0 = performance.now()
    apeMind(dt)
    pilotStep(dt)
    const tMinds = performance.now() - t0
    t0 = performance.now()
    apeTurn(dt)
    apeRegrip(dt)
    if (ape.roar > 0) {
      ape.roar -= dt
      ape.wb.goals.rear = 0.22 * min(1, ape.roar)
      ape.wb.goals.neck = -0.35
      if (ape.roar <= 0) (ape.wb.goals.rear = 0), (ape.wb.goals.neck = null)
    }
    // the jaw (tetrapod.js: the jaw shape turns about its hinge by sim.jaw): open 0.6 rad in a roar, eased (0.12 s);
    // no jaw muscles in the anatomy, so this is the one set angle of the body
    const jawWant = ape.roar > 0 ? 0.6 * min(1, ape.roar / 0.3) : 0
    ape.sim.jaw = (ape.sim.jaw ?? 0) + (jawWant - (ape.sim.jaw ?? 0)) * (1 - exp(-dt / 0.12))
    // head: look at the dragon (yaw relative to his heading)
    const tr = scene.mind.track
    if (tr) {
      const b = atan2(tr.p[0] - ape.origin[0], tr.p[2] - ape.origin[2]) - ape.yaw
      ape.wb.goals.look = clamp(wrap(b), -0.9, 0.9) * (scene.mind.action === 'brace' ? -0.6 : 1)
    }
    // wind on him (drag of a 60 m^2 profile, Cd 1): small against his weight, but it is there
    const air = wind.at(ape.origin[0], ape.origin[1] + 9, ape.origin[2])
    const q = 0.5 * 1.2 * 60
    const local = [air[0] * cos(ape.yaw) - air[2] * sin(ape.yaw), 0, air[0] * sin(ape.yaw) + air[2] * cos(ape.yaw)]
    const force = [q * local[0] * abs(local[0]), 0, q * local[2] * abs(local[2])]
    ape.wb.step(dt, { force })
    scene.stats.ape = performance.now() - t0
    t0 = performance.now()
    // Squibb: the physics, or the hand that holds him
    if (scene.pilot.state === 'held') {
      const P = scene.pilot
      const hand = handOf(P.heldBy)
      squibb.p = [hand[0], hand[1] + 1.5, hand[2]]
      squibb.v = hands.find((h) => h.name === P.heldBy).v.slice()
      P.fire = 1
      ape.pain += dt
      P.timer -= dt
      if (P.timer <= 0) {
        // the burn opens the hand: he is thrown out and away
        const out = sub3(squibb.p, ape.origin)
        const ol = hypot(out[0], out[2]) || 1
        squibb.v = [squibb.v[0] + (12 * out[0]) / ol, squibb.v[1] + 6, squibb.v[2] + (12 * out[2]) / ol]
        hitFlyer(squibb, [0, 0, 0], [(random() - 0.5) * 6, 2], 1.0)
        P.state = 'tumble'
        ape.scorched += 1
        ape.pain = 0
        endSwing()
        note('release', { why: 'burnt hand' })
      }
    } else {
      const air2 = wind.at(squibb.p[0], squibb.p[1], squibb.p[2])
      stepFlyer(squibb, dt, scene.pilot.control ?? { bank: 0, cl: 0.6, power: 0.5 }, air2)
    }
    // the hard constraint: never inside the building (the look-ahead should keep it from ever acting)
    const d = roofDistance(roof, ...squibb.p)
    scene.stats.minClear = min(scene.stats.minClear, d)
    if (d < SQUIBB_WING.radius) {
      const n = roofNormal(roof, ...squibb.p)
      for (let k = 0; k < 3; k++) squibb.p[k] += n[k] * (SQUIBB_WING.radius - d)
      const vn = squibb.v[0] * n[0] + squibb.v[1] * n[1] + squibb.v[2] * n[2]
      if (vn < 0) for (let k = 0; k < 3; k++) squibb.v[k] -= 1.3 * vn * n[k]
      // a held dragon is pushed clear of the roof by the hand that holds him: not a crash
      if (scene.pilot.state !== 'held') {
        scene.stats.crashes++
        note('graze')
      }
    }
    scene.stats.squibb = performance.now() - t0
    // fire: what the flame meets is scorched (visual only); the flame reaches 30 m along his aim
    if (scene.pilot.fire > 0) scorch(dt)
    t0 = performance.now()
    const threats = [{ p: squibb.p, v: squibb.v, radius: 22, strength: 1 }]
    if (ape.swing) threats.push({ p: handOf(ape.swing.name), v: hands.find((h) => h.name === ape.swing.name)?.v ?? [0, 0, 0], radius: 4, strength: 0.8 })
    mobStep(dt)
    flock.step(dt, threats)
    scene.stats.flock = performance.now() - t0
    t0 = performance.now()
    contactStep(dt)
    scene.stats.contact = performance.now() - t0
    scene.stats.minds = tMinds
    return scene
  }
  let scorchClock = 0
  function scorch(dt) {
    scorchClock += dt
    if (scorchClock < 0.25) return
    scorchClock = 0
    const v = squibb.v,
      l = len3(v) || 1
    for (let s = 4; s < 32; s += 2) {
      const q = [squibb.p[0] + (v[0] / l) * s, squibb.p[1] + (v[1] / l) * s - 0.1 * s, squibb.p[2] + (v[2] / l) * s]
      const head = ape.toFrame(ape.sim.headFrame.origin)
      if (len3(sub3(q, head)) < 6) {
        ape.scorched += 0.25
        scene.mind.roarWant = 1
        break
      }
      const h = roofHeight(roof, q[0], q[2])
      if (q[1] < h + 0.5) {
        scene.scorch.push({ p: [q[0], h, q[2]], t: scene.time })
        if (scene.scorch.length > 60) scene.scorch.shift()
        break
      }
    }
  }

  return Object.assign(scene, {
    step,
    onEvent(f) {
      listeners.add(f)
      return () => listeners.delete(f)
    },
    /** Set how hard Squibb presses (0..1). */
    setAggression(a) {
      scene.aggression = clamp(Number(a) || 0, 0, 1)
    },
    /** Start a run now (the pilot leaves its wait). */
    attack() {
      if (scene.pilot.state === 'hold' || scene.pilot.state === 'flee') scene.pilot.timer = 0
      if (scene.pilot.state === 'flee') scene.pilot.state = 'hold'
    },
    /** What the scene is doing, for agents and the page. */
    sense() {
      const tr = toRoof(roof, squibb.p[0], squibb.p[2])
      return {
        time_s: Math.round(scene.time * 10) / 10,
        paused: scene.paused,
        aggression: scene.aggression,
        crumble: { action: scene.mind.action, label: ape.label, yaw_deg: Math.round((ape.yaw * 180) / PI), margin_m: Math.round(ape.wb.state.margin * 100) / 100, holds: Object.keys(ape.wb.goals.holds).filter((n) => !ape.wb.goals.reach[n]).length, swats: scene.mind.swats, hits: scene.mind.hits, misses: scene.mind.misses, grabs: scene.mind.grabs, roars: scene.mind.roars, gulls_batted: scene.mind.bats, scorched: Math.round(ape.scorched * 10) / 10 },
        squibb: { state: scene.pilot.state, fire: scene.pilot.fire, speed_ms: Math.round(len3(squibb.v) * 10) / 10, height_m: Math.round(squibb.p[1]), from_roof_m: Math.round(hypot(tr[0], tr[1])), envelope_m: scene.pilot.envelope, runs: scene.pilot.runs },
        gulls: { count: flock.n, ...(({ spread, alarm }) => ({ spread_m: Math.round(spread), alarm: Math.round(alarm * 100) / 100 }))(flock.shape()) },
        wind: { from_deg: wind.from, at_roof_ms: Math.round(hypot(...wind.at(ape.origin[0], ape.origin[1], ape.origin[2])) * 10) / 10 },
      }
    },
  })
}

export { PILOT_STATES, NOMINAL, planHolds, toTrunk, limbIK }
