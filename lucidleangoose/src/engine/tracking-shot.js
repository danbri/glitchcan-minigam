// World-space dolly. The route supplies proposals in metres. This module
// composes the shot, never steering the animal to improve the composition.
import { followRig } from './cameras.js'
const { sin, cos, atan2, hypot, min, max, PI } = Math
const clamp = (x, a, b) => min(b, max(a, x))
const wrap = (a) => atan2(sin(a), cos(a))

// lean/Pavement.lean, camera_step_budget. Subdivide long frames. Integrate
// velocity first. Angles take the short way across the +/- pi seam.
export function trackAngle(state, goal, dt, limit = 0.26, acceleration = 0.48) {
  const desired = clamp(1.65 * wrap(goal - state.angle), -limit, limit)
  state.v += clamp(desired - state.v, -acceleration * dt, acceleration * dt)
  state.angle += dt * state.v
}

// Stay on one side of the line of action. Compare the present shot with
// three-quarter and broadside views. Re-evaluate at 4 Hz, hold the winner
// across short changes of attention. Camera axis is independent of head bob.
export function trackingShot({
  subject,
  path,
  clear,
  lighting,
  anticipate,
  blocked,
  scale = 0.1,
  calm = false,
}) {
  const now = () => subject.run.s.t
  const base = path.direction + PI / 2
  let last = null,
    check = -1,
    changed = -10,
    goal = base + 0.5,
    height = 0.9,
    range = 3.3
  let width = 1.7,
    edge = 0.52,
    wide = false,
    latest,
    lead = 0,
    drift = 0,
    alt = 0.9,
    arm = 3.3
  const pan = { angle: goal, v: 0 },
    gaze = { angle: path.direction, v: 0 }
  function compose(s, forward) {
    const { sun, lit, wet, reflection } = lighting(s)
    const q = path.at(s.distance),
      side = q.back ? -1 : 1
    // More lead when accelerating, ease it away approaching an obstacle,
    // hold both ends of the bend in frame when a return is imminent.
    const turn = q.bend < max(2, forward * 1.3)
    const actor = subject.gate ?? subject.focus ?? anticipate?.()
    const room = wide || turn || !!subject.gate || actor?.label === 'Fox'
    range = (room ? 4.55 : 3.28) * max(1, min(1.38, 0.7 / width))
    height = room ? 1.37 : 0.87
    if (calm) {
      range = 5.4
      height = 1.42
      goal = base + 0.12
      return
    }
    let best = -Infinity,
      wanted = goal
    // Sample each possible position once for all the candidate cameras.
    const plans = [0, 0.6, 1.25].map((t) => {
      const p = path.at(s.distance + max(0, min(forward * t, s.speed * t + 1.5 * t * t)))
      p.x += (s.x - q.x) * max(0, 1 - t)
      p.z += (s.z - q.z) * max(0, 1 - t)
      const other = actor && { x: actor.x + t * (actor.vx || 0), z: actor.z + t * (actor.vz || 0) }
      return { p, other }
    })
    // Reflective water scores only when the scene actually supplies it.
    for (const offset of [-0.92, -0.56, -0.14, 0.14, 0.56, 0.92]) {
      const a = base + offset,
        dx = sin(a),
        dz = cos(a)
      let score = 0
      for (const { p, other } of plans) {
        const eye = { x: p.x + dx * range, z: p.z + dz * range }
        if (!clear(eye, p) || blocked?.({ ...eye, y: p.y + height }, { ...p, y: p.y + 0.42 })) score -= 10
        const flank = Math.abs(sin(p.yaw - a))
        score += 1.15 * flank - 0.48 * cos(p.yaw - a)
        if (other) {
          const rx = other.x - p.x,
            rz = other.z - p.z
          const depth = range - dx * rx - dz * rz
          const separation = Math.abs(rx * dz - rz * dx) / max(0.5, depth)
          if (depth > 0.5 && separation < edge && clear(eye, other))
            score += (actor.label === 'Fox' ? 1.3 : 0.56) * (separation > edge * 0.19 ? 1 : 0.55)
        }
        if (reflection) score += reflection(p, dx, dz)
        if (wet(p.x - 10 * dx, p.z - 10 * dz)) score += 0.32
      }
      // Model a side key in sun, prefer an open background in shade.
      const key = dx * sun[0] + dz * sun[2]
      score +=
        (lit ? 0.95 : 0.32) * (1 - Math.abs(key - 0.12)) +
        (lit ? 0 : 0.42 * Number(clear(s, { x: s.x - 8 * dx, z: s.z - 8 * dz })))
      if (!turn) score += 0.32 * side * offset
      if (a === goal) score += 0.62
      if (score > best) {
        best = score
        wanted = a
      }
    }
    if (now() - changed > 2.8 && wanted !== goal) {
      goal = wanted
      changed = now()
    }
  }
  function frame(eyes) {
    const s = subject.run.s
    const elapsed = last == null ? 0 : min(0.25, max(0, now() - last))
    const p = { ...path.at(s.distance), x: s.x, z: s.z, yaw: s.yaw }
    const next = min(subject.target, s.speed + 1.2)
    if (now() >= check) {
      compose(s, next)
      check = now() + 0.25
    }
    if (last === null) {
      pan.angle = goal
      arm = range
      alt = height
      gaze.angle = p.yaw
    }
    last = now()
    const steps = max(1, Math.ceil(elapsed / 0.05)),
      dt = elapsed / steps
    for (let i = 0; i < steps; i++) {
      trackAngle(pan, goal, dt)
      const ahead = path.at(s.distance + min(1.1, 0.38 * next))
      const aim = atan2(sin(p.yaw) + sin(ahead.yaw), cos(p.yaw) + cos(ahead.yaw))
      trackAngle(gaze, aim, dt, 1.45, 3.6)
      // Lead is an offset along the street, not along a spinning body.
      const space = subject.gate ? 1.03 : min(0.5, next * 0.135)
      const desired = (p.back ? -1 : 1) * space * clamp(p.bend / 3, 0, 1) * min(1, width + 0.22)
      drift += (11 * (desired - lead) - 6.6 * drift) * dt
      lead += drift * dt
      arm += clamp((range - arm) * 1.28, -0.72, 0.72) * dt
      alt += clamp((height - alt) * 1.35, -0.26, 0.26) * dt
    }
    const a = eyes ? gaze.angle : pan.angle
    const x = p.x + lead * sin(path.direction),
      z = p.z + lead * cos(path.direction)
    const vec = (x, y, z) => [x * scale, y * scale, z * scale]
    const pose = eyes
      ? {
          eye: vec(p.x + 0.43 * sin(p.yaw), p.y + 0.56, p.z + 0.43 * cos(p.yaw)),
          target: vec(p.x + 0.43 * sin(p.yaw) + 4 * sin(a), p.y + 0.56, p.z + 0.43 * cos(p.yaw) + 4 * cos(a)),
        }
      : {
          eye: vec(x + arm * sin(a), p.y + alt, z + arm * cos(a)),
          target: vec(x, p.y + 0.42, z),
        }
    latest = { ...pose, pan: pan.angle, rate: pan.v, range: arm }
    return pose
  }
  const rig = followRig({
    start: 'cinema',
    time: now,
    locate: () => null,
    glide: 1000,
    views: {
      cinema: { name: 'Cinema', frame: () => frame(false) },
      eyes: { name: 'Eyes', frame: () => frame(true) },
      free: { name: 'Free' },
    },
  })
  const select = (view) => {
    last = null
    check = -1
    pan.v = gaze.v = 0
    rig.set(view, null, { jump: true })
  }
  return {
    rig,
    select,
    get shot() {
      return latest
    },
    get wide() {
      return wide
    },
    toggle() {
      wide = !wide
      check = -1
    },
    home() {
      wide = false
      select('cinema')
    },
    follow(camera, controls) {
      width = camera.aspect || 1
      edge = 0.9 * width * Math.tan(((camera.fov ?? 39) * PI) / 360)
      rig.follow(camera, controls)
    },
  }
}
