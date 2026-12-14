// Attach the editable portrait to a second rig in metres. Keep the portrait
// and its expression channels intact, including user edits to the scarf.
import { v, op, ref, egg, mat, xf, sweep, union, smooth, mirror } from '../../scripts/fields/kit.mjs'
import { hinge } from './gait.js'
const { cos, sin, PI, min, max } = Math
const mix = (a, b, t) => op('mix', a, b, t)
const add = (a, b) => op('add', a, b)
const paired = (name) => mix(v('right' + name), v('left' + name), op('mul', 0.5, add(1, v('sideX'))))
export const brambleStride = 2.04

export function streetPose({ time = 0, distance = 0, speed = 0, alert = 0 } = {}) {
  const motion = min(1, Math.abs(speed) / 0.75)
  const cycle = distance / brambleStride
  const beat = cycle * 2 * PI
  const bob = 0.041 * motion * cos(2 * beat + 0.12) + 0.007 * sin(time * 2.4)
  const sway = 0.025 * motion * sin(beat - 0.6)
  const out = {
    saddle: [sway, bob, 0],
    portraitBase: [sway, 1.32 + bob + 0.015 * motion * cos(beat * 2 - 0.45) + 0.04 * alert, 0.75],
    portraitTurn: [
      -3 + motion * 2.5 * sin(2 * beat) - 6 * alert,
      4 * sin(time * 0.88) - 16 * alert,
      2 * sin(beat) * motion,
    ],
    tailMid: [0.135 * sin(time * 2.92) + sway, 1.03 + bob + 0.18 * alert, -1.19 - 0.09 * alert],
    tailTip: [
      (0.25 + 0.15 * motion) * sin(time * 2.92 - 0.71),
      0.57 + bob + 0.35 * alert + 0.075 * cos(time * 5),
      -1.29 - 0.24 * alert - 0.075 * motion * cos(beat),
    ],
  }
  for (const side of ['left', 'right']) {
    for (const fore of [true, false]) {
      const front = fore ? 'Fore' : 'Hind'
      const phase = cycle + (fore === (side === 'left') ? 0 : 0.5)
      const p = phase - Math.floor(phase)
      const u = max(0, (p - 0.5) * 2)
      const lift = 16 * u * u * (1 - u) ** 2
      // During stance the hoof travels exactly opposite the road motion.
      const dz = motion * brambleStride * (0.25 - p + u * u * (3 - 2 * u))
      const x = fore ? 0.242 : 0.224
      const z = fore ? 0.715 : -0.735
      const foot = [x, 0.22 * lift * motion, z + dz]
      const start = [1.35, fore ? 0.575 : -0.635]
      const joint = fore ? [0.86, 0.465] : [0.96, -0.36]
      const end = fore ? [0.29, 0.65] : [0.49, -0.852]
      const high = [0, bob, 0.21 * dz]
      const low = [0, foot[1], 0.82 * dz - (fore ? 0.48 : 0.39) * foot[1]]
      const bent = hinge(start, joint, end, high, low, fore ? 1 : -1)
      const base = side + front
      out[base + 'Foot'] = foot
      out[base + 'Root'] = [x + (side === 'left' ? sway : -sway), start[0] + bob, start[1] + high[2]]
      out[base + 'Joint'] = [x, joint[0] + bent[1], joint[1] + bent[2]]
      out[base + 'Ankle'] = [x, end[0] + low[1], end[1] + low[2]]
    }
  }
  return out
}

export function streetBody(doc) {
  const coat = mat('fur', v('coat')),
    dark = mat('fur', v('maneColor')),
    pale = mat('fur', v('muzzleColor'))
  const sole = mat('horn', [0.068, 0.048, 0.037])
  const blend = (a, b) => ({ ...a, endColor: b.color })
  const defs = {
    ...doc.defs,
    Barrel: smooth(
      0.15,
      egg([0, 1.33, -0.04], [0.44, 0.461, 0.875], coat),
      egg([0, 1.32, 0.526], [0.403, 0.48, 0.454], coat),
      egg([0, 1.41, -0.553], [0.446, 0.465, 0.48], coat),
      egg([0, 1.124, -0.034], [0.339, 0.271, 0.604], pale),
      sweep([0, 1.51, 0.38], [0, 1.63, 0.627], [0, 1.84, 0.689], [0.325, 0.255, 0.231], coat),
    ),
    Hoof: smooth(
      0.016,
      egg([0, 0.082, 0.016], [0.115, 0.082, 0.155], sole),
      egg([0, 0.134, -0.014], [0.091, 0.058, 0.11], sole, [14, 0, 0]),
    ),
    Switch: smooth(
      0.037,
      sweep(
        add(v('saddle'), [0, 1.63, -0.893]),
        [0, 1.52, -1.175],
        v('tailMid'),
        [0.074, 0.054, 0.036],
        blend(coat, dark),
      ),
      sweep(
        v('tailMid'),
        mix(v('tailMid'), v('tailTip'), 0.71),
        v('tailTip'),
        [0.041, 0.137, 0.011],
        dark,
      ),
    ),
  }
  for (const prefix of ['Fore', 'Hind']) {
    const fore = prefix === 'Fore'
    const [root, knee, ankle, foot] = ['Root', 'Joint', 'Ankle', 'Foot'].map((id) => paired(prefix + id))
    defs[prefix + 'leg'] = union(
      smooth(
        0.058,
        sweep(
          root,
          add(mix(root, knee, 0.36), [0, 0, fore ? 0.067 : -0.14]),
          knee,
          [fore ? 0.19 : 0.222, fore ? 0.2 : 0.235, fore ? 0.119 : 0.16],
          coat,
        ),
        sweep(
          knee,
          mix(knee, ankle, 0.54),
          ankle,
          [fore ? 0.105 : 0.13, 0.073, 0.071],
          blend(coat, pale),
        ),
        sweep(
          ankle,
          add(mix(ankle, foot, 0.43), [0, 0, -0.035]),
          add(foot, [0, 0.129, -0.026]),
          [0.073, 0.051, 0.084],
          blend(pale, dark),
        ),
      ),
      xf(ref('Hoof'), foot),
    )
  }
  return {
    ...doc,
    meridianWorld: 'brambleStreet',
    camera: { distance: 5.9, theta: 0.74, phi: 1.51, target: [0, 1.54, 0] },
    channels: { ...doc.channels, sideX: 1, ...streetPose() },
    defs,
    root: union(
      xf(doc.root, v('portraitBase'), v('portraitTurn'), 0.26),
      xf(ref('Barrel'), v('saddle')),
      mirror(ref('Foreleg')),
      mirror(ref('Hindleg')),
      ref('Switch'),
    ),
  }
}
