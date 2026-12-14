// The local frames on both sides point outwards from the sagittal plane.
// Distances, lengths and speeds are in metres. The ears and gaze use time
// while the paws are indexed by distance so the trot survives speed changes.
import { hinge } from './gait.js'
const { sin, cos, PI, max, min } = Math
const ramp = (x, a, b) => {
  const u = max(0, min(1, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
const mix = (a, b, t) => a + (b - a) * t
const tau = 2 * PI
const rad = 180 / PI

function foot(phase, fore, side, move, gallop) {
  const stance = mix(0.55, 0.28, gallop)
  const p = phase - Math.floor(phase)
  const u = max(0, (p - stance) / (1 - stance))
  const lift = 16 * u * u * (1 - u) * (1 - u)
  // At a gallop reverse the moving paw sooner, keeping the rear and
  // leading feet clear of each other as the spine folds.
  const sweep = mix(u * u * u * (10 - 15 * u + 6 * u * u), u * u * (3 - 2 * u), gallop)
  const reach = mix(0.612, 1.34, gallop)
  const z = reach * (stance * 0.5 - p + sweep)
  return [
    move * (0.012 * lift - 0.009),
    move * lift * ((fore ? 0.064 : 0.055) + 0.067 * gallop),
    mix(side * 0.016, z, move),
  ]
}

export function foxPose({ time: t = 0, distance = 0, speed = 0, alert = 0, look = 0 } = {}) {
  const v = Math.abs(speed),
    move = ramp(v, 0, 0.32),
    gallop = ramp(v, 1.9, 3.7)
  const a = max(0, min(1, alert)),
    watch = max(-1.14, min(1.14, look))
  const trot = distance / 0.612,
    run = distance / 1.34
  const excite = sin(t * 2.52)
  const bounce = move * mix(-0.012 * cos(tau * trot * 2 - 2), 0.034 * sin(tau * run - 1), gallop)
  const spine = move * gallop * cos(tau * run - 0.73)
  const pelvis = [0, bounce + 0.015 * spine, 0 - 0.031 * spine]
  const chest = [0, bounce - 0.016 * spine + 0.003 * excite, 0.026 * spine]
  const neck = [
    0.046 * sin(watch),
    0.509 + 0.037 * a - 0.059 * gallop + 0.62 * bounce + 0.007 * excite,
    0.333 + 0.042 * gallop - 0.022 * a + 0.018 * spine,
  ]
  const out = {
    pelvis,
    chest,
    neck,
    headTurn: [
      4 + 2.9 * sin(1.9 * t) - 7.8 * a + 3.3 * spine,
      rad * watch + 3 * sin(t * 1.71),
      2.5 * cos(t * 1.26) - 5 * watch,
    ],
    leftEar: [-5 + 31 * gallop + 5 * a, 15 - 26 * a + 13 * sin(t * 2.13), -8 - 3 * excite],
    rightEar: [
      -7 + 34 * gallop + 3 * a,
      22 - 23 * a + 17 * sin(t * 1.47 + 0.97),
      -11 + 2 * cos(1.94 * t),
    ],
    blink: max(0, 1 - Math.abs((t % 3.87) - 2.2) * 10),
    breathe: excite,
  }
  for (const side of [1, -1]) {
    const prefix = side === 1 ? 'left' : 'right'
    const shoulder = [0, chest[1], chest[2] + move * 0.016 * sin(tau * trot) * side * (1 - gallop)]
    const hip = [0, pelvis[1], pelvis[2] - move * 0.019 * sin(tau * trot) * side * (1 - gallop)]
    function step(fore) {
      const a = foot(trot + (side > 0 ? 0.5 : 0) + (fore ? 0 : 0.5), fore, side, move, 0)
      const b = foot(run + 0.065 * side + (fore ? 0 : 0.46), fore, side, move, 1)
      return a.map((v, i) => mix(v, b[i], gallop))
    }
    const forefoot = step(true),
      hindfoot = step(false)
    shoulder[2] += 0.18 * forefoot[2] * move
    hip[2] += 0.17 * hindfoot[2] * move
    const wrist = [forefoot[0], forefoot[1], forefoot[2] - 0.32 * forefoot[1]]
    const hock = [
      hindfoot[0],
      hindfoot[1] * 0.72 - 0.035 * hindfoot[2],
      0.87 * hindfoot[2] - 0.24 * hindfoot[1],
    ]
    const elbow = hinge([0.337, 0.182], [0.216, 0.123], [0.077, 0.189], shoulder, wrist, 1)
    const knee = hinge([0.34, -0.186], [0.233, -0.087], [0.133, -0.26], hip, hock, -1)
    for (const [name, offset] of Object.entries({
      Shoulder: shoulder,
      Hip: hip,
      Elbow: elbow,
      Knee: knee,
      Wrist: wrist,
      Hock: hock,
      ForePaw: forefoot,
      HindPaw: hindfoot,
    })) {
      out[prefix + name] = offset
    }
  }
  // Six tangent-continuous tail stations with a delayed response to a
  // head turn, lifted in a sprint and held low when stalking.
  let x = 0,
    y = 0.365 + pelvis[1],
    z = -0.215 + pelvis[2]
  out.brush0 = [x, y, z]
  for (let i = 1; i <= 6; i++) {
    const u = i / 6
    const theta = 0.13 + u * (0.26 + 0.37 * sin(t * 1.86 - u * 1.78) - 0.54 * watch)
    const pitch =
      mix(-0.91 + 0.97 * u, -0.24 + 0.28 * u, gallop) +
      0.17 * a +
      0.17 * sin(2 * t - 3 * u) +
      0.28 * gallop * cos(tau * run - 2 * u)
    x += 0.089 * cos(pitch) * sin(theta)
    y += 0.089 * sin(pitch)
    z -= 0.089 * cos(pitch) * cos(theta)
    out['brush' + i] = [x, max(0.118, y), z]
  }
  return out
}
