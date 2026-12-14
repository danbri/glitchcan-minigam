import { Vector3 } from 'three'
import { swing, newGrip, gripPose, recoverFall } from './spar-grapple.js'
import { perlin } from './spar-noise.js'

// Metres, seconds and newtons. The controller asks for foot traction and
// changes of posture. Only the force integrator moves either fox.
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

function fox(side) {
  const position = new Vector3(-side * 0.573, 0, side * 0.105)
  return {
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
    m = a.muscles
  const x = sin(a.yaw),
    z = cos(a.yaw)
  const force = 96 * a.strength * (1 - 0.26 * a.fatigue)
  // Limited recruitment and response time. A heavier body takes longer
  // to arrest, even when the target velocity changes in one tick.
  const gain = 0.86
  const dx = (desiredX - v.x) * gain,
    dz = (desiredZ - v.z) * gain
  const tone = 0.03 + 0.12 * a.brace
  const stretch = 0.26 * sin((2 * PI * a.distance) / 0.612) + 0.34 * a.crouch
  const fore = force * pair(m, 'forward', 'backward', dx * x + dz * z, v.x * x + v.z * z, stretch, tone)
  const side =
    force * 0.8 * pair(m, 'left', 'right', (dx * z - dz * x) / 0.8, v.x * z - v.z * x, stretch, tone)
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
  const thrust = 121 * a.strength * tension(a.muscles.extensor, 0.55, a.crouch - 0.58)
  const work = thrust * (0.07 + 0.043 * a.crouch) * effort
  a.velocity.y = min(2.04, sqrt((2 * work) / a.mass))
}

// A compliant chest and a stiff inner limit. Tangential slip and the
// normal reaction are applied to both bodies with opposite signs.
// The contact lasts until the spring unloads, independently of behaviour.
function collide(a, b, x, z, gap) {
  const dx = b.velocity.x - a.velocity.x,
    dz = b.velocity.z - a.velocity.z
  const normal = dx * x + dz * z
  const inverseMass = 1 / a.mass + 1 / b.mass
  const reach = 0.731 + 0.043 * (a.reach + b.reach) + 0.002 * (a.mass + b.mass - 12)
  const stiffness = 4650
  const damping = 0.78 * sqrt(stiffness / inverseMass)
  const soft = gap < reach ? stiffness * (reach - gap) - damping * normal : 0
  const hard = ((0.625 - gap) / h - normal) / (h * inverseMass)
  const pressure = max(0, soft, hard)
  const shear = clamp((dx * z - dz * x) * 22, -0.29 * pressure, 0.29 * pressure)
  a.contactForce.set(-pressure * x + shear * z, 0, -pressure * z - shear * x)
  b.contactForce.copy(a.contactForce).negate()
  a.velocity.addScaledVector(a.contactForce, h / a.mass)
  b.velocity.addScaledVector(b.contactForce, h / b.mass)
  a.contact = b.contact = pressure
  return pressure
}

// With the same impulse, a light animal has to catch a much larger change
// in velocity. Feet lose purchase above a load that depends on its stance,
// muscle reserve and direction of travel. Balance comes back gradually.
function respond(a, impacting) {
  const inv = 1 / a.mass
  const dv = a.contact * h * inv
  const fit = min(a.mass * gravity, 60 * a.strength)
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

export function createSparring() {
  const actors = [fox(1), fox(-1)]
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
