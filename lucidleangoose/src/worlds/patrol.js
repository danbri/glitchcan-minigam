import { Vector3, MathUtils } from 'three'
import { flightCamera } from './flight-camera.js'
import { applyFlightPose } from './flight-pose.js'
import { acts, sampleFlight, period } from './sky-route.js'
import { gait } from './gait.js'
import { patrolRoute } from './patrol-route.js'
import { createFlyer, steer, autopilot, stepFlyer, attitude } from '../engine/characters/flyer.js'
// the sorties fly on Squibb's wing from his model (it pitches by the lift's arm); the keyed circuit gets its trim
import { SQUIBB_FLYER as SQUIBB_WING, SQUIBB_TRIM } from './squibb-wing.js'

const scale = 0.1
const length = patrolRoute.getLength()
const up = new Vector3(0, 1, 0)
const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle))

// Distance along the closed curve is authoritative for both the traveller
// and the rig. Scrubbing, slowing time and parking all preserve foot phase.
export function makePatrol(start = 0.55) {
  const flyCam = flightCamera()
  let clock = null,
    flight = null,
    breathAge = 9
  function seek(id) {
    const chapter = acts.find((a) => a.id === id)
    if (!chapter) return false
    breathAge = 9
    away = null
    clock = chapter.time
    flight = clock == null ? null : sampleFlight(clock)
    reset = true
    return true
  }
  const before = new Vector3(),
    after = new Vector3(),
    heading = new Vector3()
  const position = new Vector3()
  let travelled = 0,
    speed = 2.23,
    yaw = 0,
    u = start
  function orient() {
    patrolRoute.getPointAt(u, position)
    patrolRoute.getTangentAt(u, heading)
    yaw = Math.atan2(heading.x, heading.z)
  }
  orient()
  // A flight sample (sky-route.js sampleFlight, or a sortie) on the actor: place, attitude, gait and wing pose.
  function fly(actor, signals, pose, t, f, distance = 0) {
    const { x, y, z, yaw: angle, bank, gust } = f
    // the keyed circuit (sky-route.js) pitches with its path only: add the trim the model's lift arm gives in the air
    // (a sortie is flown on the flyer, whose attitude has it already)
    const pitch = f.pitch + (f.sortie ? 0 : SQUIBB_TRIM * (f.air ?? 0))
    position.set(x * 0.1, y * 0.1, z * 0.1)
    yaw = angle
    actor.position.copy(position)
    actor.rotation.set(-pitch, yaw, bank, 'YXZ')
    actor.scale.setScalar(scale)
    Object.assign(signals, gait(distance, t))
    signals.gust = gust
    signals.fire = Math.max(signals.fire, f.fire * Math.min(1.42, (signals.intensity ?? 1) * (signals.temper ?? 1)))
    applyFlightPose(signals, pose, f)
  }
  // A sortie (worlds/moglob-patrol.js: he spots something, or an alarm): out of the circuit to circle over a point,
  // then back to where he left it. The circuit's clock waits.
  let away = null
  function step(actor, signals, pose, lure, t, dt) {
    if (away) {
      away.time += dt
      breathAge += dt
      flight = away.sample(away.time, breathAge)
      if (!flight) {
        // back where he left: the circuit (or the walk) goes on from there
        away = null
        flight = clock == null ? null : sampleFlight(clock)
        reset = true
      } else {
        fly(actor, signals, pose, t, flight)
        return
      }
    }
    if (clock !== null) {
      clock = (clock + dt) % period
      flight = sampleFlight(clock)
      breathAge += dt
      const breath =
        MathUtils.smoothstep(breathAge, 0.18, 0.48) * (1 - MathUtils.smoothstep(breathAge, 1.55, 2.18))
      flight.fire = Math.max(breath, flight.fire)
      fly(actor, signals, pose, t, flight, clock < 4.8 ? clock * 2.23 : 0)
      if (flight.gust > 0) menace(signals, flight.gust, clock)
      if (breath > 0) {
        signals.jaw = Math.max(signals.jaw, breath)
        signals.alert = Math.max(signals.alert, breath)
        flight.label = 'Breathing fire'
      }
      return
    }
    signals.gust = 0
    const watching = lure.visible && lure.age < 4.4
    speed = MathUtils.damp(speed, watching ? 0 : 2.23, watching ? 9 : 2.4, dt)
    travelled += speed * dt
    u = (start + (travelled * scale) / length) % 1
    orient()
    actor.position.copy(position)
    actor.rotation.set(0, yaw, 0, 'YXZ')
    actor.scale.setScalar(scale)
    const half = 0.16 / length
    patrolRoute.getTangentAt(u - half, before)
    patrolRoute.getTangentAt(u + half, after)
    const curvature =
      (wrap(Math.atan2(after.x, after.z) - Math.atan2(before.x, before.z)) * scale) / 0.32
    const walk = gait(travelled, t, curvature)
    Object.assign(signals, walk)
    // Follow the next curve through the neck and the previous one with
    // the tail. Retain the independent head tracking and Verlet heights.
    const steer = (watching ? 0 : 1) * MathUtils.clamp(curvature * 4.5, -0.36, 0.36)
    signals.headTurn[1] += (steer * 180) / Math.PI
    for (const part of [signals.neck, signals.head]) {
      part[0] += walk.chestShift[0] + steer * (part === signals.head ? 2.45 : 1.55)
      part[1] += walk.chestShift[1] * 0.9
    }
    let x = walk.pelvisShift[0],
      z = -2.6
    for (let i = 0; i < pose.tail.length; i++) {
      const segment = signals['tail' + i]
      if (i) {
        const dy = segment[1] - signals['tail' + (i - 1)][1]
        const span = Math.sqrt(Math.max(0.001, 0.68 * 0.68 - dy * dy))
        patrolRoute.getTangentAt(u - ((2.6 + i * 0.68) * scale) / length, before)
        const angle =
          Math.atan2(before.x, before.z) - yaw + (0.24 * Math.sin(1.55 * t - 0.35 * i) * i) / 13
        x -= Math.sin(angle) * span
        z -= Math.cos(angle) * span
      }
      segment[0] = x
      segment[2] = z
    }
  }
  // The tracking rig translates and rotates the user's orbit, preserving
  // their chosen distance and azimuth relative to the direction of travel.
  let cameraMode = 0,
    priorYaw = 0,
    reset = true,
    riding = true
  const target = new Vector3(),
    offset = new Vector3(),
    cameraDirection = new Vector3()
  const modes = ['Street', 'Chase', 'Above']
  function follow(camera, controls) {
    if (!riding) return
    if (flight) {
      // the cinema shots are keyed to the circuit's clock: a sortie is ridden from behind
      flyCam(camera, controls, flight, flight.sortie && cameraMode === 0 ? 1 : cameraMode, reset)
      reset = false
      return
    }
    const behind = cameraMode === 1,
      above = cameraMode === 2
    const distance = behind ? -2.14 : 1.83
    patrolRoute.getPointAt(u + distance / length, cameraDirection).sub(position)
    const cameraYaw = above ? 0 : Math.atan2(cameraDirection.x, cameraDirection.z)
    target.copy(position).addScaledVector(heading, above ? 0 : behind ? 0.28 : 0.17)
    target.y += above ? 0.12 : behind ? 0.47 : 0.37
    if (reset) {
      if (above) offset.set(0.36, 3.65, 0.5)
      else
        offset
          .set(behind ? -0.36 : 0.37, behind ? 0.53 : -0.045, behind ? 2.33 : 1.61)
          .applyAxisAngle(up, cameraYaw)
      reset = false
    } else
      offset.subVectors(camera.position, controls.target).applyAxisAngle(up, wrap(cameraYaw - priorYaw))
    controls.target.copy(target)
    camera.position.copy(target).add(offset)
    priorYaw = cameraYaw
  }
  return {
    step,
    follow,
    position,
    seek,
    roar() {
      breathAge = 0
    },
    /** Ride with Squibb (the follow camera drives the person's view) or not (the view stays the person's). */
    get riding() {
      return riding
    },
    set riding(on) {
      if (on && !riding) reset = true
      riding = !!on
    },
    /**
     * Fly out to circle over (x, z) (metres, the Docklands frame) at `height` metres over `ground`, for `hold` s, and
     * back. Returns false while one is under way (a second does not replace it) unless `force`.
     */
    sortie(x, z, { ground = 3.98, height = 70, radius = 45, hold = 16, label = 'Over the spot', force = false } = {}) {
      if (away && !force) return false
      const from = flight ?? { x: position.x * 10, y: position.y * 10, z: position.z * 10, yaw, air: 0, surface: 'street', floor: 3.98 }
      const ahead = clock == null ? null : sampleFlight(clock + 0.1)
      const v = ahead && flight ? [(ahead.x - from.x) * 10, (ahead.y - from.y) * 10, (ahead.z - from.z) * 10] : [0, 0, 0]
      away = { time: 0, sample: sortiePath(from, v, [x, ground + height, z], { radius, hold, label, ground }), label }
      reset = true
      return true
    },
    /** The sortie under way: { label, time } or null. */
    get away() {
      return away && { label: away.label, time: away.time }
    },
    get flight() {
      return flight
    },
    get fraction() {
      return u
    },
    get distance() {
      return travelled
    },
    get yaw() {
      return yaw
    },
    get mode() {
      return flight && cameraMode === 0 ? (flight.sortie ? 'Chase' : 'Cinema') : modes[cameraMode]
    },
    nextView() {
      cameraMode = (cameraMode + 1) % modes.length
      reset = true
    },
    home() {
      cameraMode = 0
      reset = true
    },
  }
}

// The planted left side holds back while the head snaps toward the near
// crown. The recovering wing drives the impulse in the tree solver.
function menace(s, w, t) {
  const mix = (a, b) => MathUtils.lerp(a, b, w)
  const stroke = MathUtils.smoothstep(t, 2.7, 3.18)
  s.headTurn[1] = mix(s.headTurn[1], 60)
  s.headTurn[0] = mix(s.headTurn[0], -5 + 11 * stroke)
  s.headTurn[2] = mix(s.headTurn[2], -12)
  s.head[0] = mix(s.head[0], 2.22)
  s.head[1] = mix(s.head[1], 4.68 - 0.74 * stroke)
  s.head[2] = mix(s.head[2], 3.05)
  s.neck[0] = mix(s.neck[0], 1.83)
  s.neck[1] = mix(s.neck[1], 4.62 - 0.67 * stroke)
  s.neck[2] = mix(s.neck[2], 2.8)
  s.jaw = mix(s.jaw, 0.62 + 0.38 * stroke)
  s.alert = mix(s.alert, 1)
  s.spread = mix(s.spread, 1)
  s.beat = mix(s.beat, 1 - 1.9 * stroke)
  s.foldWings = mix(s.foldWings, 0.55 + 0.18 * stroke)
  s.wingRock = mix(s.wingRock, 8 - 17 * stroke)
}

// A sortie in metres (the Docklands frame), flown on the flyer physics of the rooftop stand
// (engine/characters/flyer.js: lift, drag, the beat's thrust, bank-to-turn; its guidance `steer` and `autopilot`):
// out from `from` (a flight sample, or the walk's place) with its velocity v0 (m/s) to a circle of `radius` round
// `centre`, `hold` seconds round it, back toward `from`. A flyer cannot land on a point by guidance alone, so the
// last stretch (from 70 m, or after 40 s on the way back) is a cubic Hermite glide from the flyer's own position
// and velocity onto `from` with v0 (onto a perch, v0 = 0). Returns sample(t, breathAge) -> a flight sample as
// sampleFlight gives (t only goes forward: the flyer is stepped by the difference), or null when he is back.
export function sortiePath(from, v0, centre, { radius = 45, hold = 16, label = 'Over the spot', ground = 3.98, wing = SQUIBB_WING } = {}) {
  const A = [from.x, from.y, from.z]
  const perched = !(from.air > 0.5)
  const toC = [centre[0] - A[0], centre[2] - A[2]]
  const flat = Math.hypot(...toC) || 1
  // from a perch or the street: a leap up and towards the spot, fast enough to fly (flyer.js stallSpeed ~17 m/s)
  const launch = Math.hypot(...v0) < 6 ? [(toC[0] / flat) * 20, 6, (toC[1] / flat) * 20] : v0.slice()
  const back = perched ? [0, 0, 0] : v0.slice()
  const f = createFlyer(wing, A, launch)
  f.power = 1
  const cruise = 25
  let phase = 'out',
    since = 0,
    last = 0,
    glide = null,
    end = Infinity
  const att = { yaw: 0, pitch: 0, roll: 0 }
  // the way back's last stretch: Hermite from (p, v) to A with `back` over d seconds
  const herm = (g, u, out, vel) => {
    const u2 = u * u,
      u3 = u2 * u
    const h00 = 2 * u3 - 3 * u2 + 1,
      h10 = u3 - 2 * u2 + u,
      h01 = -2 * u3 + 3 * u2,
      h11 = u3 - u2
    const d00 = 6 * u2 - 6 * u,
      d10 = 3 * u2 - 4 * u + 1,
      d01 = -6 * u2 + 6 * u,
      d11 = 3 * u2 - 2 * u
    for (let i = 0; i < 3; i++) {
      out[i] = h00 * g.p[i] + h10 * g.d * g.v[i] + h01 * A[i] + h11 * g.d * back[i]
      vel[i] = (d00 * g.p[i] + d10 * g.d * g.v[i] + d01 * A[i] + d11 * g.d * back[i]) / g.d
    }
  }
  const p = [0, 0, 0],
    v = [0, 0, 0]
  let yaw = from.yaw ?? 0,
    pitch = 0,
    bank = 0
  const smooth = MathUtils.smoothstep
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
  return (t, breathAge = 9) => {
    if (t >= end) return null
    const dt = Math.max(0, t - last)
    last = t
    since += dt
    if (!glide) {
      // guidance: the direction to fly and the speed (flyer.js steer), then the controls (autopilot)
      const dx = centre[0] - f.p[0],
        dz = centre[2] - f.p[2]
      const r = Math.hypot(dx, dz) || 1e-6
      let dir
      if (phase === 'out') {
        dir = [dx, (centre[1] - f.p[1]) * 1.5, dz]
        if (r < radius * 1.4) {
          phase = 'circle'
          since = 0
        }
      } else if (phase === 'circle') {
        // round the point anticlockwise seen from above, pulled onto the radius and the height
        const tx = -dz / r,
          tz = dx / r
        const k = (r - radius) / radius
        dir = [tx + (dx / r) * k * 1.5, (centre[1] - f.p[1]) / 25, tz + (dz / r) * k * 1.5]
        if (since > hold) {
          phase = 'back'
          since = 0
        }
      } else {
        const ax = A[0] - f.p[0],
          az = A[2] - f.p[2],
          rh = Math.hypot(ax, az) || 1e-6,
          dy = A[1] + 15 - f.p[1]
        // far below the place he left (the crown is 235 m up): he climbs in a spiral round it at about 9 m/s
        // (the beat's thrust is 0.45 g: a straight climb that steep stalls), else he flies straight at it
        if (dy > 30 && rh < 160) {
          const k = (rh - 70) / 70
          dir = [-az / rh + (ax / rh) * k, 0.38, ax / rh + (az / rh) * k]
        } else dir = [ax, Math.max(-0.5, Math.min(0.38, dy / 80)) * rh, az]
        const d = Math.hypot(ax, A[1] - f.p[1], az)
        if (d < 70 || since > 60) {
          glide = { p: f.p.slice(), v: f.v.slice(), d: Math.max(2.5, d / 16), t0: t }
          end = t + glide.d
        }
      }
      if (!glide) {
        const want = steer(f, dir, cruise, { turn: 1.2 })
        stepFlyer(f, dt, autopilot(f, want))
        attitude(f, att)
        p.splice(0, 3, ...f.p)
        v.splice(0, 3, ...f.v)
        yaw = att.yaw
        pitch = att.pitch
        bank = att.roll
      }
    }
    if (glide) {
      herm(glide, Math.min(1, (t - glide.t0) / glide.d), p, v)
      const sp = Math.hypot(v[0], v[2])
      if (sp > 1) yaw = Math.atan2(v[0], v[2])
      pitch = Math.atan2(v[1], Math.max(sp, 1e-6)) * Math.min(1, sp / 8)
      bank *= Math.exp(-dt * 2)
    }
    const air = perched ? smooth(t, 0, 0.8) * (glide ? 1 - smooth(t, end - 1.2, end) : 1) : 1
    const fire = Math.max(
      phase === 'circle' && !glide ? smooth(since, hold * 0.45, hold * 0.5) * (1 - smooth(since, hold * 0.62, hold * 0.7)) : 0,
      smooth(breathAge, 0.18, 0.48) * (1 - smooth(breathAge, 1.55, 2.18)),
    )
    const leg = glide ? 'Back to the patrol' : phase === 'out' ? 'Off to look' : phase === 'circle' ? label : 'Back to the patrol'
    return {
      time: 100 + t,
      x: p[0],
      y: p[1],
      z: p[2],
      air,
      pivot: null,
      surface: 'air',
      floor: ground,
      weight: 1,
      display: 0,
      fire,
      gust: 0,
      power: glide ? 0.5 : Math.max(0.3, f.power),
      // the wing beat's phase from the flyer (its frequency rises with the power)
      flap: f.flap + (glide ? 2 * Math.PI * 0.86 * (t - glide.t0) : 0),
      crouch: perched ? Math.max(1 - smooth(t, 0, 0.45), glide ? smooth(t, end - 0.6, end) : 0) * 0.8 : 0,
      impact: 0,
      label: fire > 0.05 ? 'Breathing fire' : leg,
      yaw,
      pitch: Math.max(-0.7, Math.min(0.7, wrap(pitch))) * air,
      bank: Math.max(-1.2, Math.min(1.2, bank)) * air,
      sortie: true,
    }
  }
}
