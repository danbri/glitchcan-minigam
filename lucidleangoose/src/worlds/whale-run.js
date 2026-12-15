// One circuit of the fjord, in metres and seconds. The free-flight interval
// uses the exact same gravity arc as the skin samples used to seed the spray.
import { Euler, Quaternion, Vector3, MathUtils } from 'three'
import {
  clock,
  period,
  pose,
  gravity,
  openingLag,
  breachStart as launch,
  breachEnd as sink,
} from './breach.js'
const { sin, cos, atan2 } = Math
const { smoothstep: smooth, lerp } = MathUtils
const seam = new Quaternion(),
  angle = new Euler()
const end = period + launch
const epsilon = 1e-9
const arcX = (t) => -0.72 + 4.65 * t
// t, x, z, dx/dt, dz/dt. Matching the breach velocities at both ends
// keeps the track and its tangent continuous below the waterline.
const path = [
  [sink, arcX(sink), -1.03 * sink, 4.65, -1.03],
  [4.15, 14, 3, 1.35, 3.21],
  [6.6, 13, 10, -1.9, 1.82],
  [10, 5.5, 12.8, -2.57, -0.03],
  [16, -9.65, 10.9, -2.35, -0.55],
  [19, -15.9, 8.3, -1.95, -1.45],
  [23, -19.3, -0.4, 0.7, -2.63],
  [26, -14, -6.9, 2.54, -1.55],
  [32, 0, -12.6, 2.18, -0.45],
  [36, 9.8, -13.9, 2.58, 0.06],
  [40, 19, -10.6, 1.65, 2.12],
  [44, 19.4, 0.6, -1.61, 2.8],
  [48, 10.1, 9.9, -2.73, 1.15],
  [55, -9, 13.1, -2.77, -0.37],
  [59, -17.6, 9.35, -0.83, -2.3],
  [62, -16.9, 3.9, 2.3, -1.22],
  [end, arcX(launch), -1.03 * launch, 4.65, -1.03],
]
// t, centre depth (+Y up), pitch, roll. Keep the back moving past the
// surface after the blowhole has dipped. Roll exposes the long pectoral.
const posture = [
  [sink, 3.34 - gravity * sink * sink * 0.5, 0.64 - 0.77 * sink, -1.49],
  [2.22, -11.42, -0.2, -0.72],
  [4, -5.01, 0.26, -0.13],
  [5.85, -1.54, 0.21, 0.04],
  [7.3, -0.73, 0.05, 0.04],
  [9.9, -1.15, -0.12, -0.06],
  [11.7, -1.79, 0, -0.14],
  [14, -0.99, 0.15, 0.025],
  [15.55, -0.56, 0.035, 0.055],
  [17.2, -0.75, -0.23, -0.08],
  [18.9, -1.91, -0.89, -0.105],
  [19.9, -3.45, -1.07, 0.015],
  [21.8, -7.8, -0.67, 0.1],
  [23.2, -7.25, 0.14, 0.06],
  [25.6, -1.6, 0.23, -0.055],
  [27, -0.62, 0.04, -0.05],
  [28.6, -0.79, -0.065, -0.18],
  [30.7, -0.74, 0.04, -1.09],
  [32, -0.45, 0.08, -1.69],
  [33.35, -0.81, -0.05, -1.1],
  [35.1, -1.51, -0.09, -0.19],
  [37, -1.13, 0.095, 0.08],
  [38.65, -0.65, 0.01, 0.22],
  [40, -1.11, -0.18, 0.33],
  [42.25, -2.55, -0.28, 0.12],
  [44, -2.13, 0.14, 0.03],
  [45.55, -1.1, 0.14, -0.01],
  [47.2, -0.58, 0.045, 0.01],
  [49.2, -0.9, -0.07, -0.08],
  [51, -1.58, 0.015, 0.04],
  [53.1, -0.83, 0.15, 0.08],
  [54.5, -0.57, -0.06, -0.025],
  [56, -1.05, -0.44, 0.06],
  [57.6, -2.18, -1.02, 0.18],
  [58.55, -3.56, -1.13, 0.08],
  [60.5, -8.9, -0.81, -0.14],
  [62, -12.48, -0.31, -0.24],
  [63.6, -13.31, 0.77, -0.23],
  [end, 3.34 - 0.5 * gravity * launch * launch, 1.18, -0.16],
]
const breaths = [6.12, 14.18, 25.98, 37.33, 45.72, 53.29]
const flukes = [18.1, 56.44]
const sounds = [
  [-0.89, 'launch'],
  [0.605, 'impact'],
  [3.45, 'call'],
  [22.4, 'call'],
  [33.85, 'fluke'],
  [42, 'call'],
  [60.1, 'call'],
  ...breaths.map((t) => [t, 'breath']),
  ...flukes.map((t) => [t, 'fluke']),
].sort((a, b) => a[0] - b[0])

// Advance by short spans even at 6 Hz. Discontinuous seeks must not replay
// all the sounds between the two positions.
export function whaleSounds(time, dt) {
  if (!(dt > 0 && dt <= 1)) return []
  const phase = time - openingLag + epsilon
  const hits = []
  for (const [at, id] of sounds) {
    // Count crossings in (previous, current], including the loop seam.
    if (Math.floor((phase - at) / period) > Math.floor((phase - dt - at) / period)) hits.push(id)
  }
  return hits
}
export const chapters = [
  { id: 'breach', name: 'Breach', at: -1.24 },
  { id: 'breath', name: 'Surface', at: 5.57 },
  { id: 'flukes', name: 'Fluke dive', at: 16.6 },
  { id: 'roll', name: 'Side roll', at: 29.1 },
  { id: 'pass', name: 'Swim past', at: 44.95 },
  { id: 'dive', name: 'Deep dive', at: 55.15 },
]
function span(a, t) {
  let i = 0
  while (i < a.length - 2 && a[i + 1][0] < t) i++
  return i
}
function slope(i, k) {
  // Depth extrema have zero slope. This keeps a flat gliding interval
  // between strokes and prevents overshooting a shallow waterline.
  if (i === posture.length - 1) return k === 1 ? -gravity * launch : 0
  if (!i) return k === 1 ? -gravity * sink : k === 2 ? -0.77 : 0
  const a = posture[i - 1],
    b = posture[i],
    c = posture[i + 1]
  const m = (b[k] - a[k]) / (b[0] - a[0]),
    n = (c[k] - b[k]) / (c[0] - b[0])
  return m * n <= 0 ? 0 : (2 * m * n) / (m + n)
}
function hermite(a, b, da, db, d, u) {
  return lerp(a, b, u * u * (3 - 2 * u)) + d * u * (1 - u) * ((1 - u) * da - u * db)
}
function rate(a, b, da, db, d, u) {
  return ((b - a) * 6 * u * (1 - u)) / d + (1 - u) * (1 - 3 * u) * da + u * (3 * u - 2) * db
}
function attitude(i, t, k) {
  const a = posture[i],
    b = posture[i + 1],
    d = b[0] - a[0]
  return hermite(a[k], b[k], slope(i, k), slope(i + 1, k), d, (t - a[0]) / d)
}
function windowed(t, a, b, c, d) {
  return smooth(t, a, b) * (1 - smooth(t, c, d))
}

export function swim(whale, tau) {
  if (tau >= launch && tau <= sink) {
    pose(whale, tau)
    return -0.215
  }
  const t = tau < launch ? tau + period : tau
  const i = span(path, t),
    a = path[i],
    b = path[i + 1],
    d = b[0] - a[0],
    u = (t - a[0]) / d
  const x = hermite(a[1], b[1], a[3], b[3], d, u),
    z = hermite(a[2], b[2], a[4], b[4], d, u)
  const dx = rate(a[1], b[1], a[3], b[3], d, u),
    dz = rate(a[2], b[2], a[4], b[4], d, u)
  const heading = atan2(dz, dx)
  const j = span(posture, t)
  const lift = windowed(t, 17, 18.6, 20.2, 22) + windowed(t, 55, 56.7, 59, 61)
  const pitch = attitude(j, t, 2),
    roll = attitude(j, t, 3)
  whale.position.set(x, attitude(j, t, 1), z)
  whale.rotation.set(roll, -heading, pitch, 'YZX')
  // Swim about the local long axis. Blend to the free-flight rotation
  // (about the world axes) while the entire body is under water.
  const align = 1 - smooth(t, sink, 2.35) + smooth(t, 63.85, end)
  if (align > 0) whale.quaternion.slerp(seam.setFromEuler(angle.set(roll, 0.215, pitch, 'ZXY')), align)
  const beat = windowed(t, sink, 2.9, 63.7, end)
  const airborneClock = t < 30 ? t : t - period
  whale.animate(airborneClock + 1.85, airborneClock / 1.7, { time: t, blend: beat, lift, roll })
  whale.updateMatrix()
  return heading
}

// Sample anchors at the moment a plume leaves the blowholes or a fluke
// sinks out of view. A detached puff is never dragged along by the animal.
export function createWhaleRun(whale, initial) {
  const anchor = (t, x) => {
    swim(whale, t)
    return whale.localPoint(x, 0).applyMatrix4(whale.matrix)
  }
  const blows = breaths.map((at) => ({
    at,
    origin: anchor(at, 3.54),
    velocity: anchor(at + 0.025, 3.54)
      .sub(anchor(at - 0.025, 3.54))
      .multiplyScalar(20),
  }))
  const prints = [21, 59.7].map((at) => ({ at, point: anchor(at, -6.95) }))
  let offset = 0
  const run = {
    time: 0,
    heading: 0,
    wake: 0,
    swimming: false,
    flukeAge: 100,
    flukePoint: new Vector3(),
    events: [],
    plumeAge: 100,
    label: 'Breach',
    next: chapters[1],
    focus: new Vector3(),
    scale: 1,
    get offset() {
      return offset
    },
    seek(id, now) {
      const chapter = chapters.find((item) => item.id === id)
      if (!chapter) return false
      offset = chapter.at + openingLag - now
      return true
    },
    update(t, dt) {
      this.time = t + offset
      const tau = (this.phase = clock(this.time))
      this.heading = swim(whale, tau)
      this.swimming = tau > sink || tau < launch
      this.events = whaleSounds(this.time, dt)
      this.wake = this.swimming ? smooth(whale.position.y, -3.2, -0.8) : 0
      const print = prints.findLast((item) => item.at <= tau + epsilon)
      this.flukeAge = print ? Math.max(0, tau - print.at) : 100
      if (print) this.flukePoint.copy(print.point)
      this.blow = blows.findLast((item) => item.at <= tau + epsilon)
      this.plumeAge = this.blow ? Math.max(0, tau - this.blow.at) : 100
      this.next = chapters.find((item) => item.at > tau + 0.035) ?? chapters[0]
      const dive = windowed(tau, 16.8, 18.8, 21.4, 23.8) + windowed(tau, 55, 57.3, 60, 62.6)
      this.label =
        tau < 1.85
          ? 'Breach'
          : this.plumeAge < 2.25
            ? 'Exhale'
            : dive > 0.42
              ? 'Fluke dive'
              : tau > 29 && tau < 34.6
                ? 'Side roll'
                : whale.position.y < -2.75
                  ? 'Submerged'
                  : 'Cruising'
      // A level tracking shot drifts off the falling splash, then picks
      // up the leading edge of the back. Reframe towards the flukes on dives.
      const travel = windowed(tau, 1, 5.9, 59.8, 64.2)
      const lead = 1.32 - 5 * dive
      const reach = travel * (1 - 0.25 * smooth(-whale.position.y, 3, 9))
      this.focus.set(
        (whale.position.x + lead * cos(this.heading)) * reach,
        lerp(3.38, 1.14 + dive * 0.6, travel),
        (whale.position.z + lead * sin(this.heading)) * reach,
      )
      this.scale = 1 - travel * 0.19
      // Ease up to look past the buoy on the far leg. The higher
      // sightline also reveals the fin and wake through the surface.
      this.rise =
        travel * (0.78 + 0.9 * dive) +
        4 * windowed(tau, 2.4, 6, 7.5, 13) +
        9 * windowed(tau, 31.2, 35, 37.4, 42.1) +
        4.8 * windowed(tau, 41.2, 44.8, 47, 52)
    },
  }
  if (initial) run.seek(initial, 0)
  run.update(0, 0)
  return run
}

/**
 * The whale camera: frame the whale as it passes. Apply only the change in range and elevation, so the
 * person's orbit and zoom survive every transition. run: createWhaleRun's. The camera and the controls' target
 * are in the whale's own frame (metres; a placed whale is wrapped by placed.js inFrame).
 */
export function whaleCamera(run) {
  let zoom = 1,
    rise = 0
  const offset = new Vector3()
  return {
    home() {
      zoom = 1
      rise = 0
    },
    follow(camera, controls) {
      offset.subVectors(camera.position, controls.target)
      offset.y -= rise
      offset.multiplyScalar(run.scale / zoom)
      zoom = run.scale
      rise = run.rise
      offset.y += rise
      controls.target.copy(run.focus)
      camera.position.copy(run.focus).add(offset)
    },
  }
}
