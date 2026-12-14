// Shared by the node editor, beacon field and the creature. The two inputs
// beginning with "sense" are preview values. The world supplies live samples.
import { Vector3, MathUtils } from 'three'
import { createLucidState } from '../engine/lucid-rig.js'

const V = (name) => ({ var: name })
const op = (expr, ...args) => ({ expr, args })
const param = (value, min, max, description) => ({ type: 'scalar', value, min, max, description })
export const beaconGraph = {
  title: 'Squibb · Instinct',
  version: '1.0',
  meridianWorld: 'dragon',
  description: 'The lure glows as arousal rises. Sense values are supplied by the world during play.',
  camera: { distance: 4.1, theta: 0.42, phi: 1.09, target: [0, 0, 0] },
  params: {
    senseHeat: param(
      0.64,
      0,
      1,
      'Proximity of the viewer or a visible lure. Live sensor in the caldera.',
    ),
    senseImpact: param(0.25, 0, 1, 'Recent landing noise. Live sensor in the caldera.'),
    temper: param(1, 0, 2, 'How strongly the dragon reacts. Zero calms it.'),
    wings: param(1, 0, 1.4, 'Wing extension at full alert.'),
    intensity: param(1, 0, 1.6, 'Strength of the dragon’s breath.'),
    crystal: { type: 'color3', value: [0.035, 0.76, 1.0], description: 'Lure and halo colour' },
  },
  rig: {
    derived: {
      stimulus: op('max', V('senseHeat'), V('senseImpact')),
      fury: op('mul', V('stimulus'), V('temper')),
      display: op('mul', V('fury'), V('wings')),
      flame: op('mul', V('fury'), V('intensity')),
    },
  },
  root: {
    type: 'material',
    params: { color: V('crystal'), emit: V('fury') },
    child: {
      type: 'union',
      children: [
        { type: 'sphere', params: { r: op('add', 0.34, op('mul', 0.2, V('fury'))) } },
        { type: 'torus', params: { major: 0.86, minor: 0.066 }, transform: { rotate: [42, 0, 27] } },
      ],
    },
  },
}

const v3 = (x, y, z) => new Vector3(x, y, z)
const clamp = MathUtils.clamp
const unit = (x) => clamp(x, 0, 1)
const smooth = (x, lo, hi) => MathUtils.smoothstep(x, lo, hi)
const mix = MathUtils.lerp
const delta = 1 / 120,
  link = 0.68,
  count = 14
const distanceXZ = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

// Position Verlet with compliant shape targets. The root follows the pelvis,
// the rest of the chain retains its own momentum through a lunge or turn.
export function dragonTail() {
  const target = v3(),
    d = v3(),
    p = v3()
  const joints = Array.from({ length: count }, (_, i) => v3(0, 2.14, -2.6 - link * i))
  const last = joints.map((x) => x.clone())
  function solve(t, yaw, alert, breath, lash) {
    target.set(0, 2.14 + 0.075 * breath, -2.6)
    joints[0].copy(target)
    for (let i = 1; i < count; i++) {
      const u = i / (count - 1),
        q = joints[i]
      const a =
        u * (2.22 + 0.33 * Math.sin(t * 0.77 - u * 3.1) + 0.34 * alert) -
        yaw * (0.27 + 0.74 * u) +
        lash * u * 0.65
      const b = -0.38 * Math.sin(u * 3.58) - 0.09 + 0.22 * alert * u + 0.1 * Math.cos(2 * t - 3 * u) * u
      target.addScaledVector(
        d.set(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)),
        link,
      )
      p.copy(q)
      q.addScaledVector(d.subVectors(q, last[i]), Math.exp(-delta * (9.4 - 4 * u)))
      last[i].copy(p)
      q.addScaledVector(d.subVectors(target, q), delta * delta * (128 - 93 * u))
      q.y -= 9.81 * delta * delta
    }
    for (let pass = 0; pass < 7; pass++)
      for (let i = 1; i < count; i++) {
        const a = joints[i - 1],
          b = joints[i]
        d.subVectors(b, a)
        d.multiplyScalar(1 - link / Math.max(1e-9, d.length()))
        if (i > 1) a.addScaledVector(d, 0.39)
        b.addScaledVector(d, i === 1 ? -1 : -0.61)
        const floor = 0.16 + 0.77 * (1 - i / (count - 1))
        if (b.y < floor) {
          b.y = floor
          last[i].lerp(b, 0.19)
        }
      }
  }
  for (let i = 0; i < 160; i++) solve(0, 0, 0, 0, 0)
  return { joints, solve }
}

export function dragonMind(doc = beaconGraph) {
  let control = createLucidState(doc)
  const viewer = v3(6.1, 3.4, 16),
    gaze = v3(),
    aim = v3(),
    velocity = v3(),
    eye = v3(),
    dir = v3(),
    shot = v3()
  const tail = dragonTail()
  const lure = { pos: v3(), velocity: v3(), age: 20, visible: false, bounces: 0, impulse: 0 }
  const pose = {
    time: 0,
    neck: v3(0, 4, 3.65),
    tail: tail.joints,
    head: v3(0, 4, 4.12),
    yaw: 0,
    pitch: 0,
    roll: 0,
    breath: 0,
    beat: 0,
    spread: 0.29,
    wind: 0,
    blink: 0,
    lookX: 0,
    lookY: 0,
    jaw: 0.22,
    fire: 0,
    alert: 0,
    state: 'Guarding',
    aim,
    heat: 0,
    impact: 0,
  }
  let t = 0,
    remainder = 0,
    attention = 0,
    noise = 0,
    anger = 0,
    lookV = 0,
    pitchV = 0,
    cooldown = 0,
    attack = -1,
    hit = false
  const motion = v3()
  function look(x, y, z, hold = 2.9) {
    gaze.set(x, y, z)
    attention = hold
  }
  function launch(point) {
    const dest = point.clone()
    dest.x = clamp(dest.x, -6.2, 6.2)
    dest.z = clamp(dest.z, 5.85, 9)
    dest.y = 0.27
    // Throw from a point in front of the lens. Even a low camera can see
    // the whole arc as it crosses the plane in front of the skull.
    lure.pos.lerpVectors(viewer, dest, 0.32)
    lure.pos.y = clamp(lure.pos.y * 0.68, 1.3, 4.9)
    const flight = 0.86
    lure.velocity.subVectors(dest, lure.pos).multiplyScalar(1 / flight)
    lure.velocity.y += 0.5 * 15 * flight
    lure.age = 0
    lure.visible = true
    lure.impulse = lure.bounces = 0
    attention = 0
    noise = Math.max(noise, 0.28)
  }
  function step() {
    const h = delta
    t += h
    pose.time = t
    cooldown -= h
    attention -= h
    const breath = Math.sin(1.85 * t) + 0.18 * Math.sin(3.7 * t - 0.8)
    pose.breath = breath
    noise *= Math.exp(-h * 1.6)
    lure.impulse *= Math.exp(-h * 8)
    const b = lure.pos
    if (lure.visible) {
      lure.age += h
      lure.velocity.y -= 15 * h
      b.addScaledVector(lure.velocity, h)
      if (b.y <= 0.265) {
        const speed = -lure.velocity.y
        b.y = 0.265
        if (speed > 0.4) {
          lure.impulse = unit(speed * 0.13)
          lure.bounces++
          noise = Math.max(noise, lure.impulse * (1 - smooth(distanceXZ(b, pose.neck), 4, 14)))
        }
        lure.velocity.y = speed > 0.4 ? speed * 0.46 : 0
        const friction = speed > 0.4 ? 0.27 : Math.exp(-h * 5)
        lure.velocity.x *= friction
        lure.velocity.z *= friction
      }
      if (lure.age > 7.2 || b.length() > 35) lure.visible = false
    }
    eye.copy(pose.neck)
    const near = 1 - smooth(viewer.distanceTo(eye), 4.6, 10.3)
    // The head can turn independently, but a target behind the shoulders
    // outside the visual cone has to make a sound to attract attention.
    const distance = b.distanceTo(eye)
    const sight = dir
      .subVectors(b, eye)
      .normalize()
      .dot(motion.set(Math.sin(pose.yaw), 0, Math.cos(pose.yaw)))
    const detected = lure.visible && distance < 13 && (sight > -0.11 || noise > 0.18)
    pose.heat = unit(
      Math.max(
        detected ? (1 - smooth(distance, 6, 13)) * (1 - smooth(lure.age, 4.35, 6.8)) : 0,
        near,
        attention > 0 ? 0.22 : 0,
      ),
    )
    pose.impact = noise
    const inputs = control.params
    if (typeof inputs.senseHeat === 'number') control.set('senseHeat', pose.heat)
    if (typeof inputs.senseImpact === 'number') control.set('senseImpact', noise)
    const values = control.step(h)
    const read = (key, fallback) => (Number.isFinite(values[key]) ? values[key] : fallback)
    const fury = unit(read('fury', Math.max(pose.heat, noise)))
    const alert = (pose.alert = mix(pose.alert, fury, 1 - Math.exp(-h * (fury > pose.alert ? 5 : 1.4))))
    if (detected) aim.copy(b)
    else if (attention > 0) aim.copy(gaze)
    else if (near > 0.03 && viewer.z > 1) aim.copy(viewer)
    else
      aim.set(
        1.4 + 3.7 * Math.sin(t * 0.58) - 1.75 * Math.cos(t * 1.28),
        3.15 + 0.65 * Math.sin(t * 0.85),
        12,
      )
    if (attack < 0) {
      anger = unit(anger + h * (fury > 0.51 ? fury * 1.52 : -1.2))
      if (anger >= 1 && cooldown <= 0 && (detected || near > 0.48)) {
        attack = 0
        anger = 0
        hit = false
        shot.copy(aim)
      }
    } else {
      attack += h
      if (attack < 0.79) shot.copy(aim)
      else aim.copy(shot)
      if (attack > 2.78) {
        attack = -1
        cooldown = 3.9
      }
    }
    const inhale = smooth(attack, 0, 0.57) * (1 - smooth(attack, 0.59, 0.94))
    const burst = smooth(attack, 0.71, 0.92) * (1 - smooth(attack, 1.96, 2.34))
    const lunge = smooth(attack, 0.56, 0.91) * (1 - smooth(attack, 1.93, 2.75))
    pose.fire = burst * clamp(read('flame', fury), 0, 1.42)
    if (attack > 1.36 && !hit && detected && b.distanceTo(shot) < 2 && pose.fire > 0.18) {
      hit = true
      lure.velocity
        .copy(dir.subVectors(b, eye))
        .normalize()
        .multiplyScalar(5.2 * pose.fire)
      lure.velocity.y = 4.95 * pose.fire
      lure.impulse = 1
    }
    pose.state =
      attack >= 0
        ? attack < 0.71
          ? 'Inhaling'
          : attack < 2.34
            ? pose.fire > 0.03
              ? 'Breathing fire'
              : 'Roaring'
            : 'Recovering'
        : detected
          ? 'Tracking lure'
          : near > 0.22
            ? 'Threatened'
            : attention > 0
              ? 'Watching'
              : 'Guarding'
    const lx = aim.x - eye.x,
      lz = aim.z - eye.z
    const yaw = clamp(Math.atan2(lx, Math.max(0.95, lz)), -1.16, 1.16)
    const pitch = clamp(Math.atan2(eye.y - aim.y, Math.max(1.2, Math.hypot(lx, lz))), -0.43, 0.64)
    // Critically damped gaze, heavier neck and delayed wing beat.
    lookV += (74 * (yaw - pose.yaw) - 15 * lookV) * h
    pitchV += (72 * (pitch - inhale * 0.44 - pose.pitch) - 14 * pitchV) * h
    pose.yaw += lookV * h
    pose.pitch += pitchV * h
    pose.roll = clamp(lookV * -0.065, -0.18, 0.18) + 0.054 * Math.sin(t * 1.44)
    pose.lookX = clamp((yaw - pose.yaw) * 2, -1, 1)
    pose.lookY = clamp((pose.pitch - pitch) * 2, -1, 1)
    const dx = Math.sin(yaw)
    motion.set(
      dx * (1.25 + 0.38 * alert) + 0.14 * Math.sin(t * 0.7),
      4.15 + 0.125 * breath + inhale * 0.97 - lunge * 0.31 - 0.58 * alert + 0.11 * Math.sin(0.85 * t),
      3.56 - 0.54 * dx * dx + 0.11 * Math.cos(t * 1.2) - 0.76 * inhale + 0.97 * lunge,
    )
    velocity
      .addScaledVector(dir.subVectors(motion, pose.neck), h * 41)
      .multiplyScalar(Math.exp(-h * 10.9))
    pose.neck.addScaledVector(velocity, h)
    pose.head
      .copy(pose.neck)
      .addScaledVector(
        dir.set(
          Math.sin(pose.yaw) * Math.cos(pose.pitch),
          -Math.sin(pose.pitch),
          Math.cos(pose.yaw) * Math.cos(pose.pitch),
        ),
        0.47,
      )
    pose.jaw = unit(
      0.28 +
        0.09 * breath +
        0.115 * alert -
        0.25 * inhale +
        burst * 0.85 +
        0.1 * Math.sin(6 * t) * lunge,
    )
    pose.blink = Math.max(0, 1 - Math.abs((t % 5.71) - 2.83) * 10, 1 - Math.abs((t % 8.23) - 5.6) * 11)
    pose.spread = mix(
      pose.spread,
      unit(0.29 + 0.39 * read('display', alert) + 0.46 * inhale + 0.3 * lunge + 0.082 * breath),
      1 - Math.exp(-h * 4),
    )
    pose.beat =
      0.1 * Math.sin(t * 1.8 - 0.45) +
      inhale * 0.57 -
      0.64 * Math.sin(5.8 * Math.max(0, attack - 0.58)) * lunge
    pose.wind = 0.6 * Math.sin(t * 1.2) + 0.37 * Math.sin(t * 0.51)
    tail.solve(t, pose.yaw, alert, breath, pose.beat)
  }
  return {
    viewer,
    pose,
    lure,
    look,
    launch,
    get signals() {
      return control.values
    },
    setGraph(doc) {
      control = createLucidState(doc)
    },
    advance(dt) {
      if (!Number.isFinite(dt) || dt < 0) throw Error('Invalid dragon timestep')
      remainder += Math.min(dt, 0.5)
      while (remainder + 1e-10 >= delta) {
        step()
        remainder -= delta
      }
      return pose
    },
  }
}
