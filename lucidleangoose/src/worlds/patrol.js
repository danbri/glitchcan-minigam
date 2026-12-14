import { Vector3, MathUtils } from 'three'
import { flightCamera } from './flight-camera.js'
import { applyFlightPose } from './flight-pose.js'
import { acts, sampleFlight, period } from './sky-route.js'
import { gait } from './gait.js'
import { patrolRoute } from './patrol-route.js'
import { dragon } from './dragon.js'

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
  function step(actor, signals, pose, lure, t, dt) {
    if (clock !== null) {
      clock = (clock + dt) % period
      flight = sampleFlight(clock)
      breathAge += dt
      const breath =
        MathUtils.smoothstep(breathAge, 0.18, 0.48) * (1 - MathUtils.smoothstep(breathAge, 1.55, 2.18))
      flight.fire = Math.max(breath, flight.fire)
      const { x, y, z, yaw: angle, pitch, bank, gust } = flight
      const distance = clock < 4.8 ? clock * 2.23 : 0
      position.set(x * 0.1, y * 0.1, z * 0.1)
      yaw = angle
      actor.position.copy(position)
      actor.rotation.set(-pitch, yaw, bank, 'YXZ')
      actor.scale.setScalar(scale)
      Object.assign(signals, gait(distance, t))
      signals.gust = gust
      signals.fire = Math.max(
        signals.fire,
        flight.fire * Math.min(1.42, (signals.intensity ?? 1) * (signals.temper ?? 1)),
      )
      applyFlightPose(signals, pose, flight)
      if (gust > 0) menace(signals, gust, clock)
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
    reset = true
  const target = new Vector3(),
    offset = new Vector3(),
    cameraDirection = new Vector3()
  const modes = ['Street', 'Chase', 'Above']
  function follow(camera, controls) {
    if (flight) {
      flyCam(camera, controls, flight, cameraMode, reset)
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
      return flight && cameraMode === 0 ? 'Cinema' : modes[cameraMode]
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

// This variant is an ordinary geodata world with a separate bounded actor.
// Keeping the graph object shared makes changes from the arena portable.
export function startPatrol(world, graph, chapter = 'walk') {
  const route = (world.patrol = makePatrol())
  if (!route.seek(chapter)) route.seek('trees')
  dragon(world, graph)
  const p = route.position
  return {
    camera: [p.x, p.y + 0.43, p.z + 1.7],
    target: [p.x, p.y + 0.38, p.z],
    min: 0.95,
    max: 36,
    near: 0.016,
    far: 520,
    ground: 0.415,
    fov: 53,
    portraitZoom: 28,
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
