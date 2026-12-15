import { Vector3 } from 'three'
import { swing, newGrip, gripPose, recoverFall } from './spar-grapple.js'
import { perlin } from './spar-noise.js'
import { crumbleBody, crumbleCHeight, CRUMBLE_SIZE } from './crumble-c-body.js'

// Metres, seconds and newtons. The controller asks for foot traction and
// changes of posture. Only the force integrator moves any body.
// One model for N bodies of any species (createMelee): the same muscles,
// traction, compliant contact and balance, scaled by each species' size and
// mass (SPECIES). Two foxes run the duel (the sparring bout); a giant and a
// pack run the mob (foxes surround, take turns, bite at the limbs and flee;
// the giant swats, grabs and stamps). docs/agent-physics-20261215.md, section 2.
const h = 1 / 120
const gravity = 9.81
const { atan2, sin, cos, hypot, sqrt, min, max, exp, PI } = Math
const clamp = (x, lo = 0, hi = 1) => max(lo, min(hi, x))
const ease = (v, target, rate) => v + (target - v) * (1 - exp(-rate * h))
const angle = (x) => atan2(sin(x), cos(x))
const labels = {
  watch: 'Face off',
  feint: 'Feint',
  load: 'Crouch',
  spring: 'Pounce',
  push: 'Impact',
  break: 'Break away',
  flank: 'Outflank',
  recover: 'Regroup',
}

/**
 * Species: the constants of the body model, from each animal's size. fox: the
 * sparring fox (0.6 m long, 0.4 m at the shoulder; red foxes weigh 5 to 8 kg,
 * run at up to about 13 m/s and jump about 2 m). packfox: the encounter's fox,
 * the sparring fox at 4 times its length (packFox below). ape: Crumble
 * (crumble-c-body.js: 12.7 m to the top of the back, 4.0e5 kg, stride 6.3 m). force: the ground
 * force at full drive (N); vScale: muscle shortening speeds scale with the
 * square root of size (Froude), so the giant's muscles are slower in body
 * lengths but faster in metres; stride: the stride length (m); radius: the
 * contact radius at the height foxes meet (a fox's chest; the giant's hands and
 * feet: his belly is 6 m up); fit: the load the stance holds, in fox units.
 * hard, reach, stiffness: the pair contact of two of the species (the fox
 * values are the duel's, unchanged); a mixed pair takes the sum of the radii
 * and the softer chest.
 */
const fox0 = Object.freeze({ mass: 6, force: 96, vScale: 1, stride: 0.612, thrust: 121, radius: 0.3125, hard: 0.625, reach: 0.731, stiffness: 4650, fit: 1, height: 0.4, run: 9 })
/**
 * The sparring fox at `size` times its length, as a similar animal under the same gravity (Froude): mass x
 * size^3, lengths x size, speeds and muscle shortening speeds x sqrt(size), contact stiffness x size^2 (a spring
 * that keeps the same natural period in units of the body's own time). strong: muscle force (force, thrust, fit)
 * over the similar fox's, which is already size^3 (the same multiple of body weight); a real muscle's force
 * grows with its cross-section only (size^2), so strong 1.5 at size 4 is 6 times what area scaling gives.
 */
export function packFox(size = 4, strong = 1.5) {
  const L = size,
    T = Math.sqrt(size)
  return Object.freeze({
    mass: fox0.mass * L ** 3,
    force: fox0.force * L ** 3 * strong,
    vScale: fox0.vScale * T,
    stride: fox0.stride * L,
    thrust: fox0.thrust * L ** 3 * strong,
    radius: fox0.radius * L,
    hard: fox0.hard * L,
    reach: fox0.reach * L,
    stiffness: fox0.stiffness * L ** 2,
    fit: fox0.fit * L ** 3 * strong,
    height: fox0.height * L,
    run: fox0.run * T,
    size: L,
    strong,
  })
}
export const SPECIES = Object.freeze({
  fox: fox0,
  // Owner, 2026-12-15: "Make these okes v strong and 4 times bigger than normal": 1.6 m at the shoulder, 384 kg.
  packfox: packFox(4, 1.5),
  ape: Object.freeze({
    mass: crumbleBody.trunk.mass,
    // 1.5 m/s^2 at full drive: a giant accelerates slowly (the traction limit, 0.91 g, is far above it)
    force: 1.5 * crumbleBody.trunk.mass,
    vScale: Math.sqrt(crumbleCHeight / 0.4),
    stride: crumbleBody.gait.stride,
    thrust: 0,
    // his hands and feet where the foxes meet them (1.3 m across at 19 m)
    radius: 1.3 * CRUMBLE_SIZE,
    hard: 2.6 * CRUMBLE_SIZE,
    reach: 2.8 * CRUMBLE_SIZE,
    stiffness: 4650,
    fit: crumbleBody.trunk.mass / 6,
    height: crumbleCHeight,
    // a charge: 6 m/s at 19 m, speeds scale with the square root of size
    run: 6 * Math.sqrt(CRUMBLE_SIZE),
  }),
})

function fox(side) {
  const position = new Vector3(-side * 0.573, 0, side * 0.105)
  return {
    species: 'fox',
    hurt: 0,
    seed: side === 1 ? 1337 : 7919,
    challenger: side === 1,
    contactSide: -side,
    contactWeight: 0,
    recoil: 0,
    stagger: 0,
    grip: 0,
    caught: 0,
    swing: 0,
    tumble: 0,
    fallSide: 1,
    release: null,
    grabSide: 1,
    grabPoint: new Vector3(),
    skid: 0,
    twist: 0,
    transfer: 0,
    turnSpeed: 0,
    fatigue: 0,
    pressure: 0,
    shock: 0,
    slip: 0,
    claims: 0,
    contactPoint: new Vector3(),
    position,
    velocity: new Vector3(),
    yaw: atan2(-position.x, -position.z) + (side === 1 ? -0.12 : 0.047),
    midpoint: new Vector3(),
    mass: 6,
    strength: 1,
    groundForce: new Vector3(),
    contactForce: new Vector3(),
    muscles: { forward: 0, backward: 0, left: 0, right: 0, extensor: 0 },
    time: 0,
    dt: 0,
    speed: 0,
    distance: 0,
    contact: 0,
    landing: 0,
    drive: 0,
    alert: side === 1 ? 0.92 : 0.67,
    look: side === 1 ? 0.16 : -0.12,
    lean: side === 1 ? -0.3 : 0.14,
    crouch: side === 1 ? 0.54 : 0.04,
    rear: side === 1 ? 0 : 0.12,
    pawL: side === 1 ? 0 : 0.24,
    pawR: 0,
    reach: 0,
    brace: 0,
    leap: 0,
    jaw: 0.13,
    ears: 0.23,
    tail: side === 1 ? 0.44 : 0.86,
  }
}

// Lumped opposing hindlimb muscles. Excitation rises faster than it decays.
// Shortening decreases available force. Lengthening increases braking force.
// The estimated fibre length varies through a stride and during compression.
function activate(old, excitation) {
  return ease(old, clamp(excitation), excitation > old ? 30 : 15)
}
function tension(activation, shortening, stretch) {
  const velocity =
    shortening > 0
      ? max(0, 1 - shortening / 5.2) / (1 + shortening / 2.8)
      : 1 + (0.36 * -shortening) / (0.8 - shortening)
  return activation * exp(-stretch * stretch) * velocity
}
function pair(muscles, positive, negative, demand, speed, stretch, tone) {
  muscles[positive] = activate(muscles[positive], tone + max(0, demand))
  muscles[negative] = activate(muscles[negative], tone + max(0, -demand))
  return tension(muscles[positive], speed, stretch) - tension(muscles[negative], -speed, stretch)
}

function stride(a, desiredX, desiredZ, load) {
  const v = a.velocity,
    m = a.muscles,
    sp = SPECIES[a.species]
  const x = sin(a.yaw),
    z = cos(a.yaw)
  // a hurt animal limps: less force from the injured leg
  const force = sp.force * a.strength * (1 - 0.26 * a.fatigue) * (1 - 0.45 * a.hurt)
  // Limited recruitment and response time. A heavier body takes longer
  // to arrest, even when the target velocity changes in one tick.
  const gain = 0.86
  const dx = (desiredX - v.x) * gain,
    dz = (desiredZ - v.z) * gain
  const tone = 0.03 + 0.12 * a.brace
  const stretch = 0.26 * sin((2 * PI * a.distance) / sp.stride) + 0.34 * a.crouch
  // gear: a gallop's spine and limb flexion gear body speed above the trot's (the duel spars at gear 1)
  const k = sp.vScale * (a.gear ?? 1)
  const fore = force * pair(m, 'forward', 'backward', (dx * x + dz * z) / k, (v.x * x + v.z * z) / k, stretch, tone)
  const side =
    force * 0.8 * pair(m, 'left', 'right', (dx * z - dz * x) / 0.8 / k, (v.x * z - v.z * x) / k, stretch, tone)
  m.extensor = activate(m.extensor, load)
  a.drive = max(m.forward, m.backward, m.left, m.right, m.extensor)
  a.groundForce.set(fore * x + side * z, 0, fore * z - side * x)
  if (a.position.y > 0 || v.y > 0) a.groundForce.setScalar(0)
  else {
    const traction = a.mass * gravity
    a.groundForce.clampLength(0, 0.91 * traction)
    // Slipping feet cannot steer. Kinetic friction can only dissipate
    // momentum, bounded to avoid changing direction on a single step.
    const sliding = Math.max(a.skid, a.tumble * 0.9)
    const brake = min((0.316 * traction) / max(1e-4, hypot(v.x, v.z)), a.mass / h)
    a.groundForce.multiplyScalar((1 - sliding) * (1 - 0.45 * a.stagger))
    a.groundForce.x -= v.x * sliding * brake
    a.groundForce.z -= v.z * sliding * brake
  }
  v.addScaledVector(a.groundForce, h / a.mass)
}

// Work performed over the compressed leg's extension becomes takeoff energy.
// After liftoff the centre follows a ballistic arc, with no air steering.
function hop(a, effort) {
  if (a.position.y > 0 || a.velocity.y > 0) return
  const thrust = SPECIES[a.species].thrust * a.strength * tension(a.muscles.extensor, 0.55, a.crouch - 0.58)
  const work = thrust * (0.07 + 0.043 * a.crouch) * effort
  a.velocity.y = min(2.04, sqrt((2 * work) / a.mass))
}

// A compliant chest and a stiff inner limit. Tangential slip and the
// normal reaction are applied to both bodies with opposite signs.
// The contact lasts until the spring unloads, independently of behaviour.
// b may be a part of a body (the giant's hand): `limb` gives its extra velocity.
// Forces add up over all of a body's contacts in a tick (contactForce is reset
// at the start of each tick); a body's `contact` is its largest pressure.
const LIMB_SPEED = 6
// the radius his centre keeps inside, metres (the placed glade's wood is 30 m out: placed-scenes.js hole_m; his
// rump is 7.3 m from his centre)
const GLADE = 20
// his reach with a hand, metres from the shoulder: forward 13 m at 19 m (the anatomy's hands swept to 17.4 m ahead
// of his centre, the shoulder 4.4 m ahead); behind the shoulder 4 m (he turns to reach farther back, so a fox at
// his heels is out of his hands' reach: the stamp is for it). A foot reaches 6 m from the hip. All scale with him.
const ARM = 13 * CRUMBLE_SIZE,
  ARM_BACK = 4 * CRUMBLE_SIZE,
  LEG = 6 * CRUMBLE_SIZE
function collide(a, b, x, z, gap, limb = null) {
  // a limb that arrives on top of an animal (a hand coming down) pushes it out at a
  // walking pace, not in one step: its speed and the depth it corrects are capped
  const lv = limb ? min(1, LIMB_SPEED / max(1e-9, hypot(limb.vx, limb.vz))) : 0
  const dx = b.velocity.x + (limb ? limb.vx * lv : 0) - a.velocity.x,
    dz = b.velocity.z + (limb ? limb.vz * lv : 0) - a.velocity.z
  const normal = dx * x + dz * z
  const inverseMass = 1 / a.mass + 1 / b.mass
  const A = SPECIES[a.species],
    B = SPECIES[b.species]
  const same = A === B
  const inner = same ? A.hard : A.radius + B.radius
  const reach = (same ? A.reach : inner + 0.106) + 0.043 * (a.reach + b.reach) + 0.002 * (min(a.mass, 12) + min(b.mass, 12) - 12)
  const stiffness = min(A.stiffness, B.stiffness)
  const damping = 0.78 * sqrt(stiffness / inverseMass)
  const soft = gap < reach ? stiffness * (reach - gap) - damping * normal : 0
  const hard = ((limb ? min(inner - gap, LIMB_SPEED * h) : inner - gap) / h - normal) / (h * inverseMass)
  const pressure = max(0, soft, hard)
  const shear = clamp((dx * z - dz * x) * 22, -0.29 * pressure, 0.29 * pressure)
  const fx = -pressure * x + shear * z,
    fz = -pressure * z - shear * x
  a.contactForce.x += fx
  a.contactForce.z += fz
  b.contactForce.x -= fx
  b.contactForce.z -= fz
  const sa = h / a.mass,
    sb = h / b.mass
  a.velocity.x += fx * sa
  a.velocity.z += fz * sa
  b.velocity.x -= fx * sb
  b.velocity.z -= fz * sb
  a.contact = max(a.contact, pressure)
  b.contact = max(b.contact, pressure)
  return pressure
}

// With the same impulse, a light animal has to catch a much larger change
// in velocity. Feet lose purchase above a load that depends on its stance,
// muscle reserve and direction of travel. Balance comes back gradually.
function respond(a, impacting) {
  const inv = 1 / a.mass
  const dv = a.contact * h * inv
  const fit = min(a.mass * gravity, 60 * a.strength * SPECIES[a.species].fit)
  const support = (0.78 + 0.41 * a.crouch - 0.32 * a.rear) * (1 - 0.25 * a.fatigue)
  const resistance = fit * max(0.34, support)
  const overload = max(0, a.contact - 0.77 * resistance)
  const leverage = a.contactSide * (a.challenger ? 0.044 : 0.098)
  const reaction = (leverage * dv) / 0.055
  a.turnSpeed += reaction
  a.twist = clamp(a.twist * exp(-4.7 * h) + reaction * 0.49, -1, 1)
  a.shock = a.shock * exp(-h * 6.4) + (impacting ? dv : 0)
  a.pressure = a.pressure * exp(-h * 3.35) + overload * h * inv
  a.recoil = clamp(a.shock / 1.9)
  const threshold = 0.55 + 0.28 * support + 0.13 * (a.strength - 1)
  const excess = max(0, a.pressure - threshold)
  a.slip = max(a.slip - h, min(0.57, excess * 0.34))
  const fall = clamp(excess * 1.23 + max(0, a.shock - 1.46) * 0.33)
  a.stagger = ease(a.stagger, fall, fall > a.stagger ? 29 : 2.75 + 1.3 * a.strength)
  const skid = clamp(a.slip * 7) * clamp(hypot(a.velocity.x, a.velocity.z) * 3.6)
  a.skid = ease(a.skid, skid, skid > a.skid ? 55 : 12)
  const f = a.groundForce,
    load = -(sin(a.yaw) * f.x + cos(a.yaw) * f.z) / (a.mass * gravity)
  a.transfer = ease(a.transfer, clamp(load + 0.76 * a.recoil, -1, 1), 18)
  const strain = clamp((a.drive - 0.34) * 1.55 + 0.32 * a.stagger)
  a.fatigue = clamp(a.fatigue + h * (0.25 * strain - 0.13 * (1 - strain)))
}

function advance(a) {
  const p = a.position,
    v = a.velocity
  a.time += h
  a.landing = ease(a.landing, 0, 10)
  p.x += v.x * h
  p.z += v.z * h
  if (p.y > 0 || v.y > 0) {
    p.y += h * (v.y - 0.5 * gravity * h)
    v.y -= gravity * h
    if (p.y <= 0) {
      a.landing = clamp(-v.y / 1.65)
      v.y = p.y = 0
    }
  }
  const forward = sin(a.yaw) * v.x + cos(a.yaw) * v.z
  a.speed = hypot(v.x, v.z) * clamp(forward / 0.16, -1, 1)
  a.distance += h * a.speed * (1 - a.skid)
  a.leap = ease(a.leap, clamp(11 * p.y), 23)
  const compression = clamp(a.contact / (0.73 * a.mass * gravity))
  a.brace = ease(a.brace, compression, a.contact ? 38 : 8)
}

function locatePartner(a, b) {
  const dx = b.position.x - a.position.x,
    dz = b.position.z - a.position.z
  const x = sin(a.yaw),
    z = cos(a.yaw)
  a.midpoint.set(0.5 * (z * dx - x * dz), 0.5 * (b.position.y - a.position.y), 0.5 * (x * dx + z * dz))
  // Aim for the near shoulder of the opponent in its rotated frame.
  // A defender can plant both front feet or stumble clear independently.
  const ux = sin(b.yaw),
    uz = cos(b.yaw)
  const side = -a.contactSide * 0.09
  const tx = dx + ux * 0.262 + side * uz,
    tz = dz + uz * 0.262 - side * ux
  const d = hypot(tx, tz),
    range = min(1, 0.602 / max(d, 0.001))
  a.contactPoint.set(
    (z * tx - x * tz) * range,
    0.332 + b.position.y - a.position.y - 0.105 * b.stagger - 0.045 * b.crouch,
    (x * tx + z * tz) * range,
  )
  const grab = a.challenger
    ? clamp((0.82 - d) / 0.235) * clamp(a.reach * 1.5) * clamp((a.contactPoint.z - 0.12) * 5)
    : 0
  a.contactWeight = ease(a.contactWeight, grab, grab > a.contactWeight ? 30 : 21)
}

/** The sparring bout: the duel of two foxes, the N = 2 case of createMelee. */
export function createSparring() {
  return createMelee(['fox', 'fox'])
}

/**
 * N bodies in one model. roster: species names (SPECIES), foxes first. Two of
 * one species: the duel (feint, pounce, grapple; the sparring bout, unchanged).
 * Otherwise a mob round the one body of another species (mob below).
 */
export function createMelee(roster = ['fox', 'fox']) {
  if (roster.length === 2 && roster[0] === roster[1] && roster[0] === 'fox') return duel([fox(1), fox(-1)])
  return mob(roster.map((sp, i) => animal(sp, i)))
}

// A body of any species: the fox record, with the species' mass. The giant
// stands on four limbs: no crouch, no hop, no rearing.
function animal(species, i) {
  const a = fox(i % 2 ? -1 : 1)
  a.seed = 1337 + 7919 * i
  if (species === 'fox') return a
  // size: the body's length over the sparring fox's (a pack fox: 4). The pose (spar-body.js sparPose) works in the
  // sparring fox's metres; points the solver gives in world metres (grabPoint) are divided by it there.
  if (species !== 'ape') return Object.assign(a, { species, mass: SPECIES[species].mass, size: SPECIES[species].size ?? 1 })
  return Object.assign(a, { species, mass: SPECIES[species].mass, crouch: 0, rear: 0, pawL: 0, pawR: 0, alert: 0.3, tail: 0, jaw: 0, hurt: 0 })
}

function duel(actors) {
  const [a, b] = actors
  let grapple = null,
    release = null,
    request = false,
    queuedGrip = false,
    gripSerial = 0
  let phase = 'watch',
    age = 0,
    round = 0,
    leader = 0,
    carry = 0,
    queued = null
  let contact = 0,
    peakContact = 0,
    impact = null,
    serial = 0
  let style = 0,
    side = -1,
    charged = false,
    windup = 0.22,
    delay = 0.32
  let runUp = 1.38,
    recover = 0,
    first = true
  let bearingX = 1,
    bearingZ = 0,
    opening = 0.85
  const sample = (channel) => perlin(round * 0.839 + channel * 0.31 + 1.7, 201 + channel)
  function enter(next) {
    phase = next
    age = 0
  }
  function prepare(i) {
    leader = i
    request = round === 1 || (round > 2 && (round % 3 === 1 || sample(18) > 0.06))
    style = round === 0 ? 0 : sample(1) > 0.17 ? 1 : sample(2) < -0.15 ? 2 : 0
    side = sample(3) > 0 ? 1 : -1
    for (const [n, actor] of actors.entries()) {
      actor.challenger = n === i
      actor.contactSide = actor.challenger ? side : -side
      actor.contactWeight = 0
    }
    windup = clamp(0.218 + 0.094 * sample(4) + 0.08 * actors[i].fatigue, 0.12, 0.37)
    runUp = style === 1 ? 1.16 : 1.43 + 0.19 * sample(5)
    delay = 0.36 + 0.27 * sample(6) + 0.22 * actors[i].fatigue
    charged = false
  }
  function reset(initiator = 0) {
    if (initiator !== 0 && initiator !== 1) throw RangeError('Unknown fox')
    actors.forEach((actor, i) => {
      const { mass, strength } = actor
      Object.assign(actor, fox(i ? -1 : 1), { mass, strength })
    })
    round = carry = peakContact = contact = recover = 0
    grapple = release = null
    queuedGrip = false
    impact = queued = null
    first = true
    opening = 0.85
    enter('watch')
    prepare(initiator)
    locatePartner(a, b)
    locatePartner(b, a)
  }
  reset()
  function cue(i = leader, grab = false) {
    if (i !== 0 && i !== 1) throw RangeError('Unknown fox')
    first = false
    if (['spring', 'push', 'break', 'grip'].includes(phase)) {
      queued = i
      queuedGrip = grab
    } else {
      prepare(i)
      request = grab
      if (phase !== 'load') enter('load')
    }
  }

  // Initiative is contested after each encounter. An animal that still
  // has purchase can follow through or press the advantage repeatedly.
  function initiative(a, i) {
    const capacity = 0.62 * Math.log(a.strength) + 0.34 * Math.log(a.mass / 6)
    return capacity - 1.24 * a.stagger - 0.84 * a.fatigue - 0.31 * a.claims + 0.88 * sample(7 + i)
  }
  function decide(gap, x, z) {
    age += h
    const attack = actors[leader],
      guard = actors[1 - leader]
    if (phase === 'watch') {
      if (first && age < 2 * h && b.mass * b.strength > 2.6 * a.mass * a.strength) prepare(1)
      if (age > delay) {
        first = false
        enter(round === 0 || sample(9) > 0.05 ? 'feint' : 'load')
      }
    } else if (phase === 'feint') {
      if (age > 0.37 + 0.21 * sample(10)) enter('load')
    } else if (phase === 'load') {
      if (age > windup && (gap > 1.01 || age > windup + 0.22)) {
        enter('spring')
        bearingX = leader ? -x : x
        bearingZ = leader ? -z : z
        opening = gap
      }
    } else if (phase === 'spring') {
      if (!charged && (age > 0.29 || gap < 0.975)) {
        if (!request && style !== 1 && gap < 1.63) hop(attack, style === 2 ? 0.43 : 0.87)
        charged = true
      }
      if (contact > 0) {
        enter('push')
        attack.claims = min(3, attack.claims + 1)
        guard.claims = max(0, guard.claims - 1)
      } else if (age > 1.09 || (age > 0.45 && gap > opening + 0.16)) enter('break')
    } else if (phase === 'push') {
      if (
        request &&
        gap < 0.835 &&
        attack.position.y < 0.055 &&
        guard.position.y < 0.09 &&
        age > 3 * h &&
        age < 0.11
      ) {
        grapple = newGrip(++gripSerial, leader, actors, side)
        request = false
        enter('grip')
        return
      }
      const beaten = attack.stagger > 0.34 || guard.stagger > 0.47
      if (
        gap > 0.91 ||
        (age > 0.09 && !contact) ||
        (beaten && age > 0.135) ||
        age > 0.32 + 0.14 * sample(11)
      )
        enter('break')
    } else if (phase === 'break') {
      // Wait for the moving bodies to shed momentum before deciding.
      if ((age > 0.21 && gap > 1.08 && max(a.skid, b.skid) < 0.4) || age > 0.86) {
        round++
        const next = queued ?? (initiative(b, 1) > initiative(a, 0) ? 1 : 0)
        prepare(next)
        if (queued !== null) request = queuedGrip
        recover = clamp(
          0.23 + 0.66 * actors[next].fatigue + 0.47 * max(a.stagger, b.stagger) + 0.24 * sample(12),
          0.1,
          1.05,
        )
        enter(queued !== null ? 'load' : gap > 1.7 || sample(13) < -0.15 ? 'recover' : 'flank')
        queued = null
      }
    } else if (phase === 'flank' && (age > 0.59 + 0.36 * sample(14) || gap > 1.7)) enter('recover')
    else if (phase === 'recover' && age > recover) enter(sample(15) < -0.13 ? 'load' : 'watch')
  }

  function steer(actor, i, x, z, gap) {
    const lead = i === leader,
      other = actors[1 - i],
      p = actor.position
    const load = phase === 'load',
      run = phase === 'spring',
      push = phase === 'push'
    const close = run || push
    const loss = actor.stagger
    const sway = perlin(actor.time * 1.1, actor.seed)
    const twitch = perlin(actor.time * 3.9, actor.seed + 29)
    const flank = phase === 'flank'
    const fake = phase === 'feint' && age < (lead ? 0.138 : 0.24)
    const near = clamp((1.3 - gap) / 0.53)
    // Allow one fox to stand its ground while the other changes range.
    // Pick exits locally from the space available beside the opponent.
    const radial = p.x * x + p.z * z,
      lateral = p.x * z - p.z * x
    const exit = Math.abs(lateral) > 0.32 ? -Math.sign(lateral) : side
    const edge = clamp((-radial - 0.57) / 0.47)
    const drive = clamp(0.74 * actor.strength + 0.26 * sqrt(actor.mass / 6), 0.55, 1.55)
    let forward = 0,
      across = 0
    if (phase === 'grip') {
      // Anchor under the shoulder. The caught fox can oppose motion but
      // has only three feet and loses purchase under tangential loading.
      const resistance = (actor.strength * actor.mass) / max(1, other.strength * other.mass)
      if (!lead) {
        actor.slip = max(actor.slip, 0.078 * clamp(1.8 - resistance))
        actor.skid = max(actor.skid, clamp(1.075 - 0.205 * resistance))
      }
      const hold = lead ? 0.78 : 0.12
      stride(actor, -p.x * hold, -p.z * hold, lead ? 1 : 0.4)
      return
    }
    if (run) {
      if (lead) {
        forward = (style === 1 ? 2.5 : 3.36) * drive
        across = side * (request ? 0.14 : style === 2 ? 0.73 : 0.105)
      } else {
        const react = age > 0.12 + 0.036 * twitch
        const evades = !request && style === 2 && react && round > 0
        forward = react ? (evades ? -0.24 : 0.23 + 0.23 * sway) : 0
        across = evades ? exit * 1.27 : 0.04 * twitch
      }
    } else if (push) {
      forward = lead ? (style === 1 ? 1.92 : 1.35) * drive : 0.42 * drive
      across = lead ? side * 0.32 : -actor.twist * 0.53
    } else if (phase === 'break') {
      // A beaten opponent scrambles sideways. A body with momentum
      // continues through the collision, until its own feet brake.
      const pursuit = other.stagger > 0.27 && loss < 0.16
      if (pursuit) {
        forward = clamp((gap - 1.08) * 2.4, -0.12, 1.48)
        across = 0.44 * side
      } else if (loss > 0.14) {
        forward = -0.41 * (1 - edge)
        across = exit * (0.66 + 0.51 * edge)
      } else {
        forward = (lead ? -0.62 : -1.18) * (1 - 0.77 * edge) * clamp((1.59 - gap) * 3)
        across = lead ? 0.08 : exit * (0.86 + edge * 0.6)
      }
    } else if (load) {
      forward = lead ? clamp((gap - runUp) * 4, -1.06, 1.21) : 0.035 * twitch
      across = lead ? 0.08 * side : exit * 0.21 * edge
    } else if (flank) {
      forward = clamp((gap - 1.36) * (lead ? 2 : 0.86), -0.48, 0.81)
      across = lead ? exit * (1.16 + 0.34 * twitch) : 0.06 * sway
    } else if (fake) {
      forward = lead ? 1.34 : age > 0.126 ? -0.63 : 0
      across = lead ? side * 0.51 : 0
    } else {
      const range = phase === 'feint' ? runUp + 0.15 : 1.28 + 0.09 * sway
      forward = clamp((gap - range) * (lead ? 3.2 : 1.12), -0.84, lead ? 1.73 : 0.76)
      across = lead ? 0.09 * sway : exit * edge * 0.63 + 0.18 * twitch
    }
    // Foot placement and impact torque turn the torso with inertia.
    const heading = atan2(x, z)
    const wheel = phase === 'break' && !lead ? 0.61 : flank ? 0.49 : 0.24
    const desired = heading + wheel * across + 0.13 * sway + (close ? actor.contactSide * 0.15 : 0)
    const pivot = (1 - 0.92 * actor.skid) * clamp(1.08 - 0.64 * actor.leap, 0.31, 1)
    actor.turnSpeed = ease(
      actor.turnSpeed,
      clamp(angle(desired - actor.yaw) * 10, -6, 6),
      pivot * (12 - 2 * loss),
    )
    actor.yaw = angle(actor.yaw + actor.turnSpeed * h)
    actor.look = ease(actor.look, clamp(angle(heading - actor.yaw) + 0.12 * twitch, -1, 1), 12)
    actor.lean = ease(
      actor.lean,
      clamp(0.39 * across + 0.093 * actor.turnSpeed + 0.21 * sway + 0.16 * actor.twist, -1, 1),
      10,
    )
    actor.alert = ease(
      actor.alert,
      clamp((close ? 1 : phase === 'recover' ? 0.31 : 0.76) + 0.2 * sway),
      12,
    )
    actor.ears = ease(
      actor.ears,
      clamp((close ? (lead ? 0.46 : 0.89) : 0.16) + 0.58 * loss + 0.19 * twitch),
      14,
    )
    actor.jaw = ease(
      actor.jaw,
      clamp(
        (close ? (lead ? 0.91 : 0.4) : fake && lead ? 0.5 : 0.07) + 0.58 * actor.recoil + 0.27 * twitch,
      ),
      20,
    )
    actor.tail = ease(
      actor.tail,
      clamp((lead ? 0.7 : 0.4) + 0.31 * sway - 0.69 * loss - 0.21 * actor.crouch),
      8,
    )
    const crouch =
      load && lead ? 1 : close ? (lead ? 0.12 : 0.32 + 0.31 * actor.brace) : lead ? 0.34 : 0.12
    actor.crouch = ease(
      actor.crouch,
      clamp(max(crouch + 0.12 * twitch, 0.96 * actor.landing, 0.81 * loss)),
      actor.landing > 0.2 ? 32 : 15,
    )
    const reaching = lead && close
    const lunge = reaching ? (style === 1 ? 0.18 : 0.43) * (1 - 0.75 * actor.brace) : 0
    actor.rear = ease(actor.rear, clamp(lunge + 0.12 * actor.leap + 0.03 * twitch), 17)
    const leading = reaching ? (0.25 + 0.67 * near) * (1 - 0.48 * loss) : lead && fake ? 0.36 : 0
    const free = reaching ? 0.28 * actor.leap : 0
    actor.pawL = ease(actor.pawL, actor.contactSide === 1 ? leading : free, 23)
    actor.pawR = ease(actor.pawR, actor.contactSide === -1 ? leading : free, 23)
    actor.reach = ease(actor.reach, reaching ? 0.96 - 0.25 * actor.brace : 0, 19)

    // Commit to a heading as the hind feet leave the ground. A sidestep
    // can cause a miss instead of rotating the leap to track the opponent.
    const fixed = lead && run && age > 0.074
    let dx = forward * (fixed ? bearingX : x) + across * z
    let dz = forward * (fixed ? bearingZ : z) - across * x
    // Plan braking before the edge of the glade, using predicted stopping
    // distance. In the centre of the clearing there is no restoring force.
    const r = max(0.001, hypot(p.x, p.z))
    const speed = max(0, (p.x * actor.velocity.x + p.z * actor.velocity.z) / r)
    const outward = (p.x * dx + p.z * dz) / r
    const excess = r + (speed * speed) / 12 - 1.05
    if (excess > 0) {
      const brake = max(0, outward + min(2, 3.8 * excess)) * clamp(excess * 6)
      dx -= (brake * p.x) / r
      dz -= (brake * p.z) / r
    }
    stride(actor, dx, dz, lead && (load || (run && !charged)) ? 1 : 0)
  }

  function tick() {
    for (const f of actors) {
      f.contactForce.set(0, 0, 0)
      f.contact = 0
    }
    const dx = b.position.x - a.position.x,
      dz = b.position.z - a.position.z
    const gap = hypot(dx, dz),
      x = dx / gap,
      z = dz / gap
    decide(gap, x, z)
    steer(a, 0, x, z, gap)
    steer(b, 1, -x, -z, gap)
    const closing = (a.velocity.x - b.velocity.x) * x + (a.velocity.z - b.velocity.z) * z
    let force = 0
    if (grapple) {
      const event = swing(grapple, actors, h)
      if (event) {
        release = event
        grapple = null
        enter('break')
      }
    } else force = collide(a, b, x, z, gap)
    if (force > 0 && contact === 0 && closing > 0.24 && (!impact || a.time - impact.time > 0.19)) {
      impact = {
        id: ++serial,
        time: a.time,
        speed: closing,
        impulse: 0,
        x: (a.position.x + b.position.x) * 0.5,
      }
    }
    const striking = !!impact && a.time - impact.time < 0.091
    if (striking) impact.impulse += force * h
    contact = force
    peakContact = max(contact, grapple?.tension ?? 0, peakContact * exp(-3.7 * h))
    respond(a, striking)
    respond(b, striking)
    advance(a)
    advance(b)
    locatePartner(a, b)
    locatePartner(b, a)
    if (grapple) gripPose(grapple, actors)
    for (const f of actors) recoverFall(f, h)
  }
  return {
    get grapple() {
      return grapple
    },
    get release() {
      return release
    },
    grab(i = leader) {
      cue(i, true)
    },
    reset,
    get impact() {
      return impact
    },
    actors,
    cue,
    get label() {
      if (grapple) return grapple.stage === 'bite' ? 'Leg hold' : 'Swing'
      if (release && phase === 'break' && a.time - release.time < 0.66) {
        if (!release.flung) return 'Break free'
        return actors[1 - release.leader].position.y > 0 ? 'Thrown' : 'Slide'
      }
      if (phase === 'push' || phase === 'break') {
        if (max(a.skid, b.skid) > 0.37) return a.skid > b.skid ? 'Red skids' : 'Silver skids'
        if (phase === 'push' && age > 0.12) return 'Grapple'
      }
      return labels[phase]
    },
    get phase() {
      return phase
    },
    get round() {
      return round
    },
    get leader() {
      return leader
    },
    get contact() {
      return contact
    },
    get peakContact() {
      return peakContact
    },
    setParams(i, params) {
      if (i !== 0 && i !== 1) throw new RangeError('Unknown fox')
      const actor = actors[i]
      for (const [key, lo, hi] of [
        ['mass', 3, 12],
        ['strength', 0.4, 2],
      ]) {
        const value = params?.[key]?.value ?? params?.[key]
        if (Number.isFinite(value)) actor[key] = clamp(value, lo, hi)
      }
    },
    step(dt) {
      if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Expected elapsed seconds')
      // Do not replay minutes of suspended-tab time in a single frame.
      carry += min(dt, 1)
      const ticks = Math.floor(carry / h + 1e-9)
      carry -= ticks * h
      for (let n = 0; n < ticks; n++) tick()
      a.dt = b.dt = ticks * h
    },
  }
}

// ---------------------------------------------------------------- the mob

// The giant's hands and feet in his frame (+x left side, +z forward; metres),
// as crumble-c-body.js places them (fore limbs from the shoulders at x 5.6,
// hind limbs from the hips at x 3.6 at his first 19 m), swinging through a
// stride; every length here is as measured at 19 m and scaled with him (G).
const G = CRUMBLE_SIZE
const LIMBS = Object.freeze([
  Object.freeze({ name: 'left hand', x: 5.8 * G, z: 8 * G, swing: 5 * G, phase: 0.25, fore: true }),
  Object.freeze({ name: 'right hand', x: -5.8 * G, z: 8 * G, swing: 5 * G, phase: 0.75, fore: true }),
  Object.freeze({ name: 'left foot', x: 3.8 * G, z: -3 * G, swing: 4 * G, phase: 0, fore: false }),
  Object.freeze({ name: 'right foot', x: -3.8 * G, z: -3 * G, swing: 4 * G, phase: 0.5, fore: false }),
])
// Where a slam lands in his frame: the hand in front (the anatomy's stomp, crumble.js).
const SLAM = Object.freeze([5.6 * G, 10.5 * G])
const SHOULDER = [5.6 * G, 4.4 * G],
  HIP = [3.6 * G, -5 * G]
// the pack's holding distance from his centre (m): out of a hand's reach while he walks (his hand reaches
// SHOULDER + ARM = 11.6 m ahead), plus the fox's own body
const RING = 13
// where a routed fox rests: in the wood round the glade (its hole is 30 m: placed-scenes.js), still in sight
const REST = 36
/** The pack in the encounter, by default (a parameter of the event: event=fox-fight.crumble-<n>). */
export const PACK = 7
/** A roster of n pack foxes and the giant. */
export const packRoster = (n = PACK) => [...Array(Math.max(1, Math.min(12, Math.round(n)))).fill('packfox'), 'ape']

/**
 * A pack of foxes and a giant (Crumble). Foxes mob a threat bigger than
 * themselves (as they and many small animals do a dog or a badger): they
 * surround it out of reach, take turns (one fox, or two when the pack is five
 * or more) to dart in at a hind foot or a hand and bite, feint in front to
 * draw his head, and run when he charges or when hurt. The giant wheels on a
 * fox at his heels, swats sideways, slams a hand down (a 1.5 s wind-up, the
 * anatomy's stomp), stamps at a fox by his feet and grabs a fox within his
 * hand's reach (a constraint: it is held, then flung). Bites from a big
 * pack hurt him: he limps, and two bites on one side close together take him
 * off balance for a moment. Injuries are limps and flight, never wounds.
 * Nothing ends for good: a routed pack rests in the wood, heals, regroups and
 * comes back; a hurt giant backs off, and the pack waits.
 */
function mob(actors) {
  const foxes = actors.filter((f) => f.species !== 'ape'),
    ape = actors.find((f) => f.species === 'ape')
  const S = SPECIES[foxes[0]?.species ?? 'fox']
  // fox size against the sparring fox (lengths), and its square root (speeds, Froude)
  const F = S.height / SPECIES.fox.height,
    sF = sqrt(F),
    R = S.radius
  const tokens = foxes.length >= 5 ? 2 : 1
  const A = {
    mode: 'watch',
    age: 0,
    target: null,
    aim: new Vector3(),
    side: 1,
    grabbed: null,
    struck: false,
    annoyed: 0,
    look: 0,
    hit: 0,
    heavy: false,
    hitSerial: 0,
    bitten: [],
  }
  const limbs = LIMBS.map((l) => ({ ...l, y: 0, vx: 0, vz: 0, r: SPECIES[ape.species].radius }))
  const events = []
  let time = 0,
    carry = 0,
    turns = [],
    serial = 0,
    contact = 0,
    peakContact = 0,
    impact = null,
    phase = 'fight',
    phaseAge = 0,
    rounds = 1
  const rnd = (k) => 0.5 + 0.5 * perlin(time * 0.37 + k * 1.91, 17 + k)
  function say(kind, who, extra = {}) {
    events.push({ id: ++serial, t: time, kind, who, ...extra })
    while (events.length > 32) events.shift()
  }
  function reset() {
    time = carry = contact = peakContact = phaseAge = 0
    turns = []
    impact = null
    phase = 'fight'
    rounds = 1
    events.length = 0
    Object.assign(ape, animal(ape.species, actors.indexOf(ape)), { position: new Vector3(0, 0, 0), velocity: new Vector3(), yaw: 0, hurt: 0 })
    Object.assign(A, { mode: 'watch', age: 0, target: null, grabbed: null, struck: false, annoyed: 0, look: 0, hit: 0, bitten: [] })
    const n = foxes.length
    foxes.forEach((f, k) => {
      // spread on an arc in front of him; a bigger pack spreads wider
      const a = PI - min(2.6, 0.55 * n) / 2 + (k * min(2.6, 0.55 * n)) / max(1, n - 1)
      Object.assign(f, animal(f.species, k), { seed: 1337 + 7919 * k, mass: f.mass, strength: f.strength })
      f.position.set(sin(a) * (RING + 8), 0, cos(a) * (RING + 8))
      f.yaw = atan2(-f.position.x, -f.position.z)
      // its place on the ring, from his heading: behind and beside him, none straight in front
      const slot = PI + (n > 1 ? (k / (n - 1) - 0.5) * 2 * min(2.4, 0.5 * n) : 0)
      Object.assign(f, { mode: 'circle', age: k * 0.35, slot, hurt: 0, bites: 0, gone: false, held: 0, recent: 0 })
    })
    pass()
    say('start', 'all')
  }

  // the hands and feet in the ground plane this tick, with their velocities
  function placeLimbs() {
    const s = sin(ape.yaw),
      c = cos(ape.yaw)
    const phase = ape.distance / SPECIES[ape.species].stride
    for (const l of limbs) {
      let x = l.x,
        z = l.z + l.swing * sin(2 * PI * (phase + l.phase)),
        y = 0
      // the slamming hand goes up and comes down on the aim; the grabbing hand holds the fox up; the swatting hand
      // sweeps low across from his side to the aim
      const striking = (A.mode === 'slam' || A.mode === 'stamp') && l.fore === (A.mode === 'slam') && Math.sign(l.x) === A.side
      if (striking) {
        const lift = A.age < 1.2 ? clamp(A.age / 0.9) : clamp((1.5 - A.age) / 0.3)
        y = 9 * G * lift
        const [ax, az] = reach(l, c, s)
        const k = clamp(A.age / 1.5)
        x += (ax - x) * k
        z += (az - z) * k
      }
      if (A.mode === 'swat' && l.fore && Math.sign(l.x) === A.side) {
        const [ax, az] = reach(l, c, s)
        const k = clamp((A.age - 0.25) / 0.45)
        // out to the side first, then across onto the aim
        x += (ax + A.side * 3 * G - x) * clamp(A.age / 0.25) * (1 - k) + (ax - x) * k
        z += (az - z) * k
        y = 2.5 * G * (1 - k)
      }
      if (A.mode === 'grab' && l.fore && Math.sign(l.x) === A.side) {
        const k = clamp(A.age / 0.6)
        const [ax, az] = reach(l, c, s)
        x += (ax - x) * k
        z += (az - z) * k
        y = A.grabbed ? 4 * G : 1.2 * G * (1 - k)
      }
      const wx = ape.position.x + x * c + z * s,
        wz = ape.position.z - x * s + z * c
      l.vx = (wx - (l.wx ?? wx)) / h - ape.velocity.x
      l.vz = (wz - (l.wz ?? wz)) / h - ape.velocity.z
      l.wx = wx
      l.wz = wz
      l.y = y
    }
  }
  // the aim in his frame, no farther than a limb reaches from its shoulder or hip
  function reach(l, c, s) {
    let ax = (A.aim.x - ape.position.x) * c - (A.aim.z - ape.position.z) * s,
      az = (A.aim.x - ape.position.x) * s + (A.aim.z - ape.position.z) * c
    const jx = Math.sign(l.x) * (l.fore ? SHOULDER[0] : HIP[0]),
      jz = l.fore ? SHOULDER[1] : HIP[1],
      most = l.fore ? (az < jz ? ARM_BACK : ARM) : LEG
    const d = hypot(ax - jx, az - jz)
    if (d > most) (ax = jx + ((ax - jx) * most) / d), (az = jz + ((az - jz) * most) / d)
    return [ax, az]
  }
  const limbAt = (l) => ({ x: l.wx, z: l.wz })
  const dist = (f, p) => hypot(f.position.x - p.x, f.position.z - p.z)
  // the bearing of a point from his heading, radians (+ to his left)
  function bearing(x, z) {
    return angle(atan2(x - ape.position.x, z - ape.position.z) - ape.yaw)
  }
  // the foxes in the fight now (not held, not resting in the wood)
  const active = () => foxes.filter((f) => f.mode !== 'rest' && f.mode !== 'leave' && f.mode !== 'held')
  // a fox within that hand's reach (his frame: from the shoulder, ARM ahead and ARM_BACK behind it)
  function inHand(f, hand) {
    const dx = f.position.x - ape.position.x,
      dz = f.position.z - ape.position.z
    const x = dx * cos(ape.yaw) - dz * sin(ape.yaw) - Math.sign(hand.x) * SHOULDER[0],
      z = dx * sin(ape.yaw) + dz * cos(ape.yaw) - SHOULDER[1]
    return hypot(x, z) < (z < 0 ? ARM_BACK : ARM) + R
  }

  function apeThink() {
    A.age += h
    const live = active()
    // the target: the fox that bit last, else the nearest in front
    let best = null,
      score = Infinity
    for (const f of live) {
      const d = dist(f, ape.position) + 6 * G * Math.abs(bearing(f.position.x, f.position.z)) - (f === A.target ? 4 * G : 0) - 8 * G * f.recent
      if (d < score) (score = d), (best = f)
    }
    // two bites on one side within 0.8 s take him off balance; hurt as he is, he backs off
    A.bitten = A.bitten.filter((b) => time - b.t < 0.8)
    if (A.mode !== 'stagger' && A.mode !== 'backoff' && A.bitten.length >= 2 && A.bitten.every((b) => b.side === A.bitten[0].side)) {
      begin('stagger', A.target, A.bitten[0].side)
      A.bitten = []
      return
    }
    if (A.mode === 'watch' && ape.hurt > 0.6) {
      begin('backoff', null)
      return
    }
    if (A.mode === 'watch') {
      A.target = best
      if (!best) return
      const d = dist(best, ape.position),
        b = bearing(best.position.x, best.position.z)
      // a fox at his feet behind: stamp at it; one by his side in a hand's reach: swat; one in front in reach:
      // slam; farther: charge when annoyed
      const foot = limbs.slice(2).find((l) => dist(best, limbAt(l)) < 3.2 * G + R)
      let hand = null
      // the hand on the fox's side, if the fox is biting or darting in within that hand's reach
      const near = (f) => {
        if (f.mode !== 'bite' && !(f.mode === 'dart' && dist(f, ape.position) < 12 * G + R)) return null
        const hand = limbs[bearing(f.position.x, f.position.z) > 0 ? 0 : 1]
        return inHand(f, hand) ? hand : null
      }
      const grabbed = live.find((f) => (hand = near(f)))
      if (foot && A.age > 0.4) begin('stamp', best, foot.x > 0 ? 1 : -1)
      else if (grabbed && A.age > 0.3 && rnd(3) > 0.35) begin('grab', grabbed, hand.x > 0 ? 1 : -1)
      else if (Math.abs(b) > 0.5 && Math.abs(b) < 1.9 && inHand(best, limbs[b > 0 ? 0 : 1]) && A.age > 0.5) begin('swat', best, b > 0 ? 1 : -1)
      else if (Math.abs(b) < 0.45 && d < 15 * G + R && d > 6 * G && A.age > 0.8) begin('slam', best, b > 0 ? 1 : -1)
      else if (Math.abs(b) < 0.35 && d > 13 * G && d < 28 && A.annoyed > 0.4 && A.age > 1.5) begin('charge', best, 1)
    } else if (A.mode === 'charge') {
      if (A.age > 2.6 || !A.target || A.target.mode === 'rest' || dist(A.target, ape.position) < 9 * G) begin('recover')
    } else if (A.mode === 'slam' || A.mode === 'stamp' || A.mode === 'swat') {
      // the aim follows the target until the hand starts down: then it is committed
      const commit = A.mode === 'stamp' ? 0.3 : A.mode === 'swat' ? 0.35 : 0.9
      if (A.age < commit && A.target) {
        const k = 1 - exp(-h * 3)
        const want = A.mode === 'slam' ? slamPoint(A.target) : A.target.position
        A.aim.x += (want.x - A.aim.x) * k
        A.aim.z += (want.z - A.aim.z) * k
      }
      const strike = A.mode === 'stamp' ? 1.0 : A.mode === 'swat' ? 0.7 : 1.5
      if (!A.struck && A.age >= strike) {
        A.struck = true
        // the hand (2.2 m across the knuckles at 19 m), the swat's sweep (2.6 m) or the foot (1.8 m), and the fox's body
        land((A.mode === 'stamp' ? 1.8 : A.mode === 'swat' ? 2.6 : 2.2) * G + R - SPECIES.fox.radius, A.mode !== 'swat')
      }
      if (A.age > strike + (A.mode === 'swat' ? 0.5 : 0.9)) begin('recover')
    } else if (A.mode === 'grab') {
      const f = A.target
      if (!A.grabbed && A.age >= 0.6) {
        const hand = limbs.find((l) => l.fore && Math.sign(l.x) === A.side)
        if (f && f.mode !== 'rest' && dist(f, limbAt(hand)) < 1.9 * G + R && f.position.y < 0.3 * F) {
          A.grabbed = f
          f.mode = 'held'
          f.age = 0
          say('holds', f.index)
        } else {
          say('grab-miss', f?.index ?? -1)
          begin('recover')
        }
      }
      if (A.grabbed && A.age > 1.9) {
        fling(A.grabbed)
        begin('recover')
      }
    } else if (A.mode === 'stagger') {
      // off balance: no blows; the trunk's postural reflex brings him back (crumble.js: alert, the rear-up)
      if (A.age > 1.3) begin('recover')
    } else if (A.mode === 'backoff') {
      // hurt: he walks away from the pack to the far side of the glade and stands, then turns on them again
      if (A.age > 8 && ape.hurt < 0.5) begin('watch')
    } else if (A.mode === 'recover' && A.age > 1.1) begin('watch')
  }
  function slamPoint(f) {
    // lead the target a little: where it will be when the hand lands
    const left = max(0, 1.5 - A.age)
    return { x: f.position.x + f.velocity.x * left * 0.3, z: f.position.z + f.velocity.z * left * 0.3 }
  }
  function begin(mode, target = A.target, side = A.side) {
    A.mode = mode
    A.age = 0
    A.target = target
    A.side = side
    A.struck = false
    if (target) A.aim.set(target.position.x, 0, target.position.z)
    if (mode !== 'recover' && mode !== 'watch') say(mode, target?.index ?? -1)
    if (mode === 'watch' || mode === 'recover' || mode === 'stagger' || mode === 'backoff') A.grabbed = null
  }
  // a hand or foot comes down: every fox within reach of the point is thrown and hurt by its share of the blow
  function land(radius, heavy) {
    A.hit = A.side
    A.heavy = heavy
    A.hitSerial++
    let hits = 0
    const shock = 2.5 * G
    for (const f of active()) {
      const d = dist(f, A.aim)
      if (f.position.y > 0.5 * F || d > radius + shock) continue
      // a direct blow inside the radius, the shock and the spray of earth outside it
      const direct = d < radius
      const fall = direct ? 1 : clamp(1 - (d - radius) / shock) * 0.35
      const nx = (f.position.x - A.aim.x) / max(d, 0.1),
        nz = (f.position.z - A.aim.z) / max(d, 0.1)
      const dv = (heavy ? 7 : 6) * fall
      f.velocity.x += nx * dv
      f.velocity.z += nz * dv
      if (direct) f.velocity.y = 2.2 * fall
      f.stagger = max(f.stagger, fall)
      f.slip = max(f.slip, 0.5 * fall)
      f.hurt = clamp(f.hurt + (direct ? 0.5 : 0.12 * fall))
      if (direct) {
        hits++
        f.release = { flung: true, time: f.time, speed: dv, side: A.side }
        f.fallSide = nx * cos(f.yaw) - nz * sin(f.yaw) > 0 ? 1 : -1
      }
      say(direct ? 'hit' : 'shock', f.index, { dv: Math.round(dv * 10) / 10 })
      if (direct && (!impact || time - impact.time > 0.2)) impact = { id: ++serial, time, speed: dv, impulse: f.mass * dv, x: f.position.x }
    }
    if (!hits) say('miss', A.target?.index ?? -1)
  }
  // grabPoint of a fox held by one foreleg: its wrist raised in front of the shoulder on the held side, in world
  // metres (localBite in spar-body.js turns it back into the fox's frame)
  function held(f, side) {
    const k = f.size ?? 1,
      c = cos(f.yaw),
      s = sin(f.yaw)
    const lx = side * 0.09 * k,
      ly = 0.3 * k,
      lz = 0.36 * k
    f.grabSide = side
    f.grabPoint.set(f.position.x + c * lx + s * lz, f.position.y + ly, f.position.z - s * lx + c * lz)
  }

  function fling(f) {
    const nx = sin(ape.yaw + A.side * 1.2),
      nz = cos(ape.yaw + A.side * 1.2)
    f.velocity.set(nx * 5, 3, nz * 5)
    f.position.y = max(f.position.y, 0.01)
    f.mode = 'flee'
    f.age = 0
    f.hurt = clamp(f.hurt + 0.3)
    f.release = { flung: true, time: f.time, speed: 5.8, side: A.side }
    // let go: no longer held (caught stayed 1 after a fling, so the pose kept the hold for the rest of the run)
    f.caught = 0
    say('fling', f.index)
  }

  // ---- the foxes
  function foxThink(f, k) {
    f.age += h
    f.recent = max(0, (f.recent ?? 0) - h * 0.5)
    const d = dist(f, ape.position)
    const toward = (ape.velocity.x * (f.position.x - ape.position.x) + ape.velocity.z * (f.position.z - ape.position.z)) / max(d, 0.1)
    if (f.mode === 'held') return
    if (f.mode === 'rest') {
      // in the wood: it lies up and heals (a limp fades over about 20 s)
      f.hurt = max(0, f.hurt - h * 0.025)
      return
    }
    // hurt: it limps away to the wood, out of the fight until the pack regroups
    if (f.hurt >= 0.45 || phase === 'regroup') {
      f.mode = 'rest'
      f.age = 0
      say('rests', k)
      if (turns.includes(k)) pass(k)
      return
    }
    // a wind-up or a charge aimed near it: run, after its reaction time (0.12 to 0.3 s)
    const react = 0.12 + 0.18 * ((f.seed % 7) / 7)
    const striking = A.mode === 'slam' || A.mode === 'stamp' || A.mode === 'swat'
    const threatened =
      (striking && A.age > react && !A.struck && dist(f, A.aim) < 5.5 * G + R) ||
      (A.mode === 'charge' && A.target === f && A.age > react) ||
      (toward > 2 * sF && d < 20)
    if (threatened && f.mode !== 'flee') {
      f.mode = 'flee'
      f.age = 0
      if (turns.includes(k)) pass(k)
      return
    }
    if (f.mode === 'flee') {
      if (f.age > 1.4 && d > RING + 3 && !threatened) {
        f.mode = 'circle'
        f.age = 0
      }
      return
    }
    // a hurt giant backs off: the pack holds its ring and waits
    const wary = A.mode === 'backoff'
    if (f.mode === 'circle') {
      // a fox with a turn darts in when he faces away, or when he is off balance; the one in front sometimes feints
      const behind = Math.abs(bearing(f.position.x, f.position.z)) > 1.9
      const opening = A.mode === 'stagger' || (behind && A.mode !== 'charge')
      if (turns.includes(k) && opening && f.age > 1.2 && !wary) {
        f.mode = 'dart'
        f.age = 0
        // the nearest hind foot; a hand when it is much nearer (a fox that came round his side)
        const cost = (l) => dist(f, limbAt(l)) + (l.fore ? 1.5 * F : 0)
        f.limb = limbs.reduce((p, l) => (cost(l) < cost(p) ? l : p), limbs[2])
        say('dart', k)
      } else if (!turns.includes(k) && Math.abs(bearing(f.position.x, f.position.z)) < 0.8 && f.age > 2.5 && rnd(10 + k) > 0.6 && !wary) {
        f.mode = 'feint'
        f.age = 0
        say('feint', k)
      }
    } else if (f.mode === 'dart') {
      if (dist(f, limbAt(f.limb)) < f.limb.r + R + 0.7 * F) {
        f.mode = 'bite'
        f.age = 0
        f.bites++
        A.annoyed = min(1, A.annoyed + 0.35)
        f.recent = 1
        // a bite hurts him by the fox's size: a sting from a 6 kg fox, a wound's limp from a pack of big ones
        ape.hurt = clamp((ape.hurt ?? 0) + 0.035 * clamp(f.mass / 384, 0, 2))
        A.bitten.push({ t: time, side: Math.sign(f.limb.x) })
        say('bite', k, { limb: f.limb.name })
      } else if (f.age > 4) {
        f.mode = 'circle'
        f.age = 0
        pass(k)
      }
    } else if (f.mode === 'bite') {
      if (f.age > 0.35) {
        f.mode = 'retreat'
        f.age = 0
        pass(k)
      }
    } else if (f.mode === 'retreat') {
      if (d > RING || f.age > 3) {
        f.mode = 'circle'
        f.age = 0
      }
    } else if (f.mode === 'feint' && f.age > 0.9) {
      f.mode = 'circle'
      f.age = 0
      A.annoyed = min(1, A.annoyed + 0.1)
    }
  }
  // the turns go to the least hurt foxes still in the fight, not the ones that just went
  function pass(from = null) {
    if (from != null) turns = turns.filter((t) => t !== from)
    const live = active()
      .filter((f) => !turns.includes(f.index) && f.index !== from)
      .sort((p, q) => p.hurt - q.hurt + 0.3 * (p.bites - q.bites))
    while (turns.length < tokens && live.length) turns.push(live.shift().index)
  }
  // the pack as a whole: routed when fewer than two are left in the fight; it regroups in the wood and comes back
  // when three (or all, if fewer) have healed and 10 s have passed
  function packThink() {
    phaseAge += h
    if (phase === 'fight') {
      if (active().length < min(2, foxes.length) && !A.grabbed) {
        phase = 'regroup'
        phaseAge = 0
        turns = []
        say('rout', 'all')
      }
    } else if (phaseAge > 10) {
      const fit = foxes.filter((f) => f.mode === 'rest' && f.hurt < 0.2)
      if (fit.length >= min(3, foxes.length)) rally()
    }
    // while they rest he calms down and his limp fades
    if (phase === 'regroup' || A.mode === 'backoff') ape.hurt = max(0, (ape.hurt ?? 0) - h * (phase === 'regroup' ? 0.03 : 0.01))
  }
  function rally() {
    phase = 'fight'
    phaseAge = 0
    rounds++
    for (const f of foxes)
      if (f.mode === 'rest' || f.mode === 'leave') {
        f.mode = 'circle'
        f.age = 0
        f.hurt = min(f.hurt, 0.2)
      }
    pass()
    say('rally', 'all')
  }

  function foxSteer(f) {
    const p = f.position,
      d = dist(f, ape.position)
    const ox = (p.x - ape.position.x) / max(d, 0.1),
      oz = (p.z - ape.position.z) / max(d, 0.1)
    let tx = p.x,
      tz = p.z,
      speed = 0
    const run = SPECIES[f.species].run
    if (f.mode === 'circle') {
      // hold a place on the ring, spread behind and beside him (his heading + the slot); wider while he backs off
      const a = ape.yaw + f.slot
      const r = RING + (A.mode === 'backoff' ? 6 : 0)
      tx = ape.position.x + sin(a) * r
      tz = ape.position.z + cos(a) * r
      speed = 3.2 * sF
    } else if (f.mode === 'dart') {
      tx = f.limb.wx
      tz = f.limb.wz
      speed = 0.85 * run
    } else if (f.mode === 'bite') {
      tx = f.limb.wx
      tz = f.limb.wz
      speed = 1.5 * sF
    } else if (f.mode === 'retreat' || f.mode === 'flee') {
      // away from him, and away from the blow's aim when one is coming
      let ax = ox,
        az = oz
      if ((A.mode === 'slam' || A.mode === 'stamp' || A.mode === 'swat') && !A.struck) {
        const e = max(0.1, dist(f, A.aim))
        ax += (2 * (p.x - A.aim.x)) / e
        az += (2 * (p.z - A.aim.z)) / e
      }
      const n = hypot(ax, az) || 1
      tx = p.x + (ax / n) * 10 * F
      tz = p.z + (az / n) * 10 * F
      speed = f.mode === 'flee' ? run : 0.7 * run
    } else if (f.mode === 'feint') {
      // a short rush at his face and back
      const inward = f.age < 0.45
      tx = p.x - ox * (inward ? 4 : -4) * F
      tz = p.z - oz * (inward ? 4 : -4) * F
      speed = 0.6 * run
    } else if (f.mode === 'rest' || f.mode === 'leave') {
      // to its own place in the wood's edge, on the side it was on; a slow trot, a limp when hurt
      const a = atan2(p.x, p.z)
      const want = f.restAt ?? (f.restAt = a)
      tx = sin(want) * REST
      tz = cos(want) * REST
      speed = 0.3 * run
    }
    // the wood round the glade is their cover, not an exit: they run along its edge, not away for good
    const tr = hypot(tx, tz)
    if (tr > REST + 3) (tx *= (REST + 3) / tr), (tz *= (REST + 3) / tr)
    const dx = tx - p.x,
      dz = tz - p.z,
      n = hypot(dx, dz)
    // a fox going for a hand or foot brakes to its surface (the limb's radius and its own chest), not into it
    const stop = f.mode === 'dart' || f.mode === 'bite' ? f.limb.r + R + 0.14 * F : 0
    // slow down in time: over the ramp, or the distance its feet need to stop from that speed (0.7 g)
    const ramp = max((f.mode === 'dart' ? 2.5 : 1.5) * F, (speed * speed) / (1.4 * gravity))
    const v = speed * clamp((n - stop) / ramp) * (1 - 0.55 * f.hurt)
    // a gallop when running in or away; the trot's gear otherwise
    f.gear = v > 4 * sF ? 3.5 : 1
    const vx = n > 1e-3 ? (dx / n) * v : 0,
      vz = n > 1e-3 ? (dz / n) * v : 0
    stride(f, vx, vz, f.mode === 'dart' ? 0.4 : 0)
    if (f.mode !== 'rest') f.restAt = null
    // heading: along the run, or at him while holding or biting
    const face = f.mode === 'circle' || f.mode === 'bite' || hypot(f.velocity.x, f.velocity.z) < 0.6 * sF ? atan2(-ox, -oz) : atan2(f.velocity.x, f.velocity.z)
    f.turnSpeed = ease(f.turnSpeed, clamp(angle(face - f.yaw) * 10, -9, 9), 14 * (1 - 0.8 * f.skid))
    f.yaw = angle(f.yaw + f.turnSpeed * h)
    const close = f.mode === 'bite' || f.mode === 'dart'
    const scared = f.mode === 'flee' || f.mode === 'held'
    f.look = ease(f.look, clamp(angle(atan2(-ox, -oz) - f.yaw), -1, 1), 10)
    f.alert = ease(f.alert, scared ? 1 : close ? 0.95 : f.mode === 'rest' ? 0.5 : 0.75, 10)
    f.jaw = ease(f.jaw, f.mode === 'bite' ? 0.95 : f.mode === 'feint' ? 0.6 : scared ? 0.35 : 0.1, 18)
    f.ears = ease(f.ears, scared ? 0.95 : close ? 0.6 : 0.3, 12)
    f.tail = ease(f.tail, scared ? 0.15 : 0.6 - 0.4 * f.hurt, 8)
    f.crouch = ease(f.crouch, f.mode === 'circle' ? 0.45 : f.mode === 'bite' ? 0.3 : 0.12, 10)
    f.lean = ease(f.lean, clamp(0.093 * f.turnSpeed, -1, 1), 10)
    // a limp: the hurt foreleg held up while it moves
    const limp = f.hurt > 0.15 ? clamp((f.hurt - 0.15) * 4) : 0
    f.pawL = ease(f.pawL, limp * (0.5 + 0.3 * sin((f.distance * 9) / F)), 12)
    f.pawR = ease(f.pawR, 0, 12)
    f.reach = ease(f.reach, f.mode === 'bite' ? 0.8 : 0, 15)
  }

  function apeSteer() {
    const sp = SPECIES[ape.species]
    const t = A.target
    const hurt = ape.hurt ?? 0
    let want = ape.yaw,
      speed = 0,
      // his trunk turns at 0.86 rad/s at most (0.7 rad/s at 19 m; turn rates scale as 1/sqrt(size)); he wheels
      // faster on a fox that bit his heel; a limp slows both
      rate = (0.7 / sqrt(G)) * (1 - 0.4 * hurt)
    if (t && A.mode === 'watch') {
      want = atan2(t.position.x - ape.position.x, t.position.z - ape.position.z)
      const d = dist(t, ape.position)
      speed = d > 16 * G + R ? 1.6 * sqrt(G) : d < 8 * G ? -0.6 : 0
      if (t.recent > 0.5) rate *= 2
    } else if (t && A.mode === 'charge') {
      want = atan2(t.position.x - ape.position.x, t.position.z - ape.position.z)
      speed = sp.run * (1 - 0.5 * hurt)
    } else if (A.mode === 'slam' && t) {
      // turn the slam's hand onto the aim
      const sx = A.side * SLAM[0]
      want = atan2(A.aim.x - ape.position.x, A.aim.z - ape.position.z) - atan2(sx, SLAM[1])
      // step in or back so the hand lands on it
      const reachOut = hypot(SLAM[0], SLAM[1])
      speed = A.age < 1.0 ? clamp((dist(t, ape.position) - reachOut) * 0.6, -1, 2) : 0
    } else if ((A.mode === 'stamp' || A.mode === 'swat') && t) {
      want = ape.yaw + 0.3 * bearing(t.position.x, t.position.z)
    } else if (A.mode === 'stagger') {
      // off balance: a lurch to the bitten side, then still
      want = ape.yaw + A.side * 0.25
      rate *= 0.5
    } else if (A.mode === 'backoff') {
      // away from the pack's middle, to the far side of the glade
      let cx = 0,
        cz = 0,
        n = 0
      for (const f of active()) (cx += f.position.x), (cz += f.position.z), n++
      if (n) {
        const gx = ape.position.x - cx / n,
          gz = ape.position.z - cz / n
        want = atan2(gx, gz)
        speed = hypot(ape.position.x + gx, ape.position.z + gz) > 0 && A.age < 6 ? 1.3 * sqrt(G) * (1 - 0.4 * hurt) : 0
      }
    } else if (phase === 'regroup' && A.mode === 'watch') {
      // the pack is in the wood: he walks his glade, slowly, round its middle
      want = atan2(-ape.position.z, ape.position.x) + 0.3
      speed = 0.9 * sqrt(G)
    }
    if (phase === 'regroup' && !t) {
      want = ape.yaw + 0.25 * sin(time * 0.2)
      speed = 0.9 * sqrt(G)
    }
    // back into the glade: the wood's trunks stop a giant (a fox runs among them). His centre stays inside
    // GLADE, so his body (7.3 m from his centre to his rump and shoulders) keeps off a wood 30 m out.
    const r = hypot(ape.position.x, ape.position.z)
    let vx = sin(ape.yaw) * speed,
      vz = cos(ape.yaw) * speed
    if (r > GLADE - 2) {
      vx -= (ape.position.x / r) * 1.5 * (r - GLADE + 2)
      vz -= (ape.position.z / r) * 1.5 * (r - GLADE + 2)
    }
    stride(ape, vx, vz, 0)
    const out = hypot(ape.position.x, ape.position.z)
    if (out > GLADE) {
      ape.position.x *= GLADE / out
      ape.position.z *= GLADE / out
      const radial = (ape.velocity.x * ape.position.x + ape.velocity.z * ape.position.z) / GLADE
      if (radial > 0) {
        ape.velocity.x -= (radial * ape.position.x) / GLADE
        ape.velocity.z -= (radial * ape.position.z) / GLADE
      }
    }
    // a slam plants him
    if (A.mode === 'slam' && A.age > 1.2) rate = 0
    ape.turnSpeed = ease(ape.turnSpeed, clamp(angle(want - ape.yaw) * 1.5, -rate, rate), 2.5)
    ape.yaw = angle(ape.yaw + ape.turnSpeed * h)
    const winding = A.mode === 'slam' || A.mode === 'stamp' || A.mode === 'grab' || A.mode === 'swat'
    const look = t ? clamp(bearing(t.position.x, t.position.z), -0.6, 0.6) : 0
    A.look = ease(A.look, look, 4)
    // the anatomy's wind-up (crumble.js): alert rises over 0.26 to 0.91 s and drops as the hand comes down at 1.5 s
    const strike = A.mode === 'stamp' ? 1.0 : A.mode === 'swat' ? 0.7 : 1.5
    const s = A.age / strike
    ape.alert =
      A.mode === 'grab'
        ? clamp(A.age / 0.4)
        : A.mode === 'stagger'
          ? 0.6 * (1 - clamp(A.age / 1.3))
          : winding
            ? MathSmooth(s * 1.5, 0.26, 0.91) * (1 - MathSmooth(s * 1.5, 1.32, 1.5))
            : ease(ape.alert, A.mode === 'charge' ? 0.5 : 0.2 + 0.4 * A.annoyed, 3)
    A.annoyed = max(0, A.annoyed - h * 0.03)
  }

  function contacts() {
    // fox with fox
    for (let i = 0; i < foxes.length; i++)
      for (let j = i + 1; j < foxes.length; j++) {
        const a = foxes[i],
          b = foxes[j]
        if (a.mode === 'held' || b.mode === 'held') continue
        const dx = b.position.x - a.position.x,
          dz = b.position.z - a.position.z
        const gap = hypot(dx, dz)
        if (gap > 1.2 * F || abs(a.position.y - b.position.y) > 0.4 * F) continue
        contact = max(contact, collide(a, b, dx / gap, dz / gap, gap))
      }
    // fox with his hands and feet (his belly is 4 m up: they pass under it)
    for (const f of foxes) {
      if (f.mode === 'held' || f.position.y > 1 * F) continue
      for (const l of limbs) {
        if (l.y > S.height) continue
        const dx = l.wx - f.position.x,
          dz = l.wz - f.position.z
        const gap = hypot(dx, dz)
        if (gap > l.r + R + 1.5 * F) continue
        const pressure = collide(f, ape, dx / gap, dz / gap, gap, l)
        contact = max(contact, pressure)
        if (pressure > 0) f.contactSide = dx * cos(f.yaw) - dz * sin(f.yaw) > 0 ? 1 : -1
      }
    }
  }

  function hold() {
    // the grab is a constraint: the fox's body is pinned to the hand, 2.7 m up, until it is flung
    const f = A.grabbed
    if (!f) return
    const hand = limbs.find((l) => l.fore && Math.sign(l.x) === A.side)
    f.position.set(hand.wx, hand.y, hand.wz)
    f.velocity.set(ape.velocity.x + hand.vx, 0, ape.velocity.z + hand.vz)
    f.caught = 1
    // the held foreleg's wrist, in the hand: where the pose pins it (spar-body.js heldForeleg). Without it the pose
    // read the default grabPoint, the world origin, 10 to 20 m away: the 2026-12-15 'silver fox 5' fault (a body
    // and a foreleg drawn many metres long). In the fox's own frame, sparring-fox metres, times its size.
    held(f, A.side)
    f.held += h
    f.stagger = max(f.stagger, 0.6)
    // it twists and bites the fingers: a strong one may slip out before the fling (a big fox: often)
    if (f.held > 0.5 && rnd(20 + f.index) > 0.93 - 0.1 * f.strength - 0.15 * clamp(F - 1, 0, 3) / 3) {
      say('slips', f.index)
      ape.hurt = clamp((ape.hurt ?? 0) + 0.02 * clamp(f.mass / 384, 0, 2))
      f.caught = 0
      f.mode = 'flee'
      f.age = 0
      f.position.y = max(0.01, f.position.y)
      A.grabbed = null
      begin('recover')
    }
  }

  function tick() {
    time += h
    for (const f of actors) {
      f.contactForce.set(0, 0, 0)
      f.contact = 0
    }
    contact = 0
    A.hit = 0
    placeLimbs()
    packThink()
    foxes.forEach((f, k) => foxThink(f, k))
    apeThink()
    apeSteer()
    for (const f of foxes) if (f.mode !== 'held') foxSteer(f)
    contacts()
    hold()
    peakContact = max(contact, peakContact * exp(-3.7 * h))
    for (const f of actors) {
      if (f.mode === 'held') {
        f.time += h
        continue
      }
      respond(f, false)
      advance(f)
      recoverFall(f, h)
      if (f.species !== 'ape' && f.release && f.position.y === 0 && f.time - f.release.time > 1.2) f.release = null
    }
    ape.position.y = 0
    ape.velocity.y = 0
  }

  foxes.forEach((f, k) => (f.index = k))
  ape.index = -1
  reset()
  const sim = {
    actors,
    foxes,
    ape,
    limbs,
    events,
    reset,
    get label() {
      const m = A.mode
      if (phase === 'regroup') return 'Pack regroups'
      if (m === 'slam') return A.age < 0.91 ? 'Winding up' : A.age < 1.5 ? 'Arms up' : 'Slam'
      if (m === 'stamp') return 'Stamp'
      if (m === 'swat') return 'Swat'
      if (m === 'grab') return A.grabbed ? 'Holds a fox' : 'Grab'
      if (m === 'charge') return 'Charge'
      if (m === 'stagger') return 'Off balance'
      if (m === 'backoff') return 'Crumble backs off'
      const biting = foxes.find((f) => f.mode === 'bite')
      if (biting) return 'Bite at the ' + biting.limb.name
      if (foxes.some((f) => f.mode === 'dart')) return 'Dart in'
      if (foxes.some((f) => f.mode === 'feint')) return 'Feint'
      return m === 'recover' ? 'Regroup' : 'Mob'
    },
    /** 'fight' or 'regroup' (the pack is in the wood, healing; it comes back). */
    get phase() {
      return phase
    },
    get mode() {
      return A.mode
    },
    get round() {
      return rounds
    },
    get leader() {
      return turns[0] ?? 0
    },
    get turns() {
      return turns.slice()
    },
    get contact() {
      return contact
    },
    get peakContact() {
      return peakContact
    },
    get impact() {
      return impact
    },
    get grapple() {
      return null
    },
    get release() {
      return null
    },
    /** True while the pack is routed (resting in the wood); it regroups and comes back. */
    get over() {
      return phase === 'regroup'
    },
    /** Call the pack back now: the resting foxes come out of the wood (the hurt ones limp). */
    rally() {
      if (phase === 'regroup' || foxes.some((f) => f.mode === 'rest')) rally()
    },
    /** For the giant's anatomy (crumble.js drive): where he is and what his body does this frame. */
    drive() {
      const hit = A.hit
      A.hit = 0
      const forward = sin(ape.yaw) * ape.velocity.x + cos(ape.yaw) * ape.velocity.z
      return { x: ape.position.x, z: ape.position.z, yaw: ape.yaw, speed: max(0, forward), alert: ape.alert, look: A.look, label: sim.label, hit, heavy: A.heavy }
    },
    /** A fox's turn now (an agent's cue), or the giant grabs (grab). */
    cue(i = turns[0] ?? 0) {
      const f = foxes[i]
      if (f && f.mode !== 'rest') {
        turns = [i, ...turns.filter((t) => t !== i)].slice(0, tokens)
        f.age = 9
      }
    },
    grab(i = turns[0] ?? 0) {
      const f = foxes[i]
      if (f && f.mode !== 'rest') begin('grab', f, bearing(f.position.x, f.position.z) > 0 ? 1 : -1)
    },
    setParams(i, params) {
      const actor = actors[i]
      if (!actor) throw new RangeError('Unknown body')
      // the SDF fox's sliders are a sparring fox's (3 to 12 kg); a pack fox is that fox scaled (mass x F^3)
      const kg = SPECIES[actor.species].mass / SPECIES.fox.mass
      for (const [key, lo, hi, k] of [
        ['mass', 3, 12, kg],
        ['strength', 0.4, 2, 1],
      ]) {
        const value = params?.[key]?.value ?? params?.[key]
        if (Number.isFinite(value) && actor.species !== 'ape') actor[key] = clamp(value, lo, hi) * k
      }
    },
    sense() {
      return {
        state: sim.label,
        phase,
        round: rounds,
        giant: { mode: A.mode, annoyed: Math.round(A.annoyed * 100) / 100, hurt: Math.round((ape.hurt ?? 0) * 100) / 100, speed: Math.round(hypot(ape.velocity.x, ape.velocity.z) * 100) / 100 },
        foxes: foxes.map((f) => ({ mode: f.mode, hurt: Math.round(f.hurt * 100) / 100, bites: f.bites, distance_m: Math.round(dist(f, ape.position) * 10) / 10 })),
        last: events.slice(-5).map((e) => e.kind + (e.who === 'all' || e.who < 0 ? '' : ' ' + e.who)),
      }
    },
    step(dt) {
      if (!Number.isFinite(dt) || dt < 0) throw new RangeError('Expected elapsed seconds')
      carry += min(dt, 1)
      const ticks = Math.floor(carry / h + 1e-9)
      carry -= ticks * h
      for (let n = 0; n < ticks; n++) tick()
      for (const f of actors) f.dt = ticks * h
    },
  }
  return sim
}
const abs = Math.abs
function MathSmooth(x, a, b) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
