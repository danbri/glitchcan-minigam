// Bind the shared footing skill to the existing 17-link human. No new
// geometry or force model. solve.js and solve-gpu.js own weight transfer,
// swing, contact and any recovery that supersedes this voluntary request.
import { bipedFooting, chooseStep, runnerFooting } from './biped-footing.js'
import { LINK, SOLE, SOLE_HALF } from './characters/muscle-body/model.js'
import { outOf, PHASE, stands } from './characters/muscle-body/solve.js'

const pads = SOLE.flatMap((x) => [[x, -SOLE_HALF], [x, SOLE_HALF]])
export const humanFooting = bipedFooting([pads, pads])
export const humanRunnerFooting = runnerFooting(humanFooting)

/** Union of the very same solids that produce impulses in createRoom.
 * A coincident wall and floor must fail in either registration order. */
export function roomField(shapes) {
  return (x, y, z) => {
    let distance = Infinity, ny = 0
    for (const shape of shapes) {
      const [n, d] = outOf(shape, [x, y, z])
      if (!Number.isFinite(d) || !Number.isFinite(n[1])) return null
      if (d < distance) {
        distance = d
        ny = n[1]
      } else if (d === distance) ny = Math.min(ny, n[1])
    }
    return { distance, ny }
  }
}

/** Evaluate short, straight step requests from quiet double support. The
 * stepper accepts metres from the stance ankle and uses y = 0 in the room.
 * Preview the opposite foot at the same stride. It receives no command.
 * See solve.js plan() and solve-gpu.js for the stepper's 0.23 m width bias. */
export function requestFooting(room, actor, { leg, strides, preview = false }) {
  const st = actor.stepper
  if (!room.people.includes(actor) || !st || st.phase !== PHASE.quiet || !stands(actor)) return null
  if (leg !== 0 && leg !== 1) throw RangeError('Invalid leg')
  if (![0, 1].every((k) => actor.touch.some((c) => c.foot === k && c.load > 0))) return null
  const stance = leg === 0 ? LINK.footLeft : LINK.foot
  const [x, , z] = actor.kin.p[stance], r = actor.kin.r[stance]
  const yaw = Math.atan2(-r[2][0], r[0][0]), c = Math.cos(yaw), s = Math.sin(yaw)
  const width = 0.172, side = leg === 0 ? width : -width
  const candidates = strides.filter((stride) => {
    if (!Number.isFinite(stride) || stride <= 0) throw RangeError('Expected a positive stride')
    return Math.hypot(stride, width) <= st.g[13]
  }).map((stride) => {
    return {
      leg, stride, x: x + c * stride + s * side, y: 0, z: z - s * stride + c * side, yaw,
      next: { leg: 1 - leg, x: x + 2 * c * stride, y: 0, z: z - 2 * s * stride, yaw },
    }
  })
  const chosen = chooseStep(preview ? humanRunnerFooting : humanFooting, roomField(room.shapes), candidates)
  if (!chosen) return null
  Object.assign(st, {
    leg, phase: PHASE.shift, t: 0, led: true, ask: [chosen.stride, width - 0.23, 0],
  })
  return chosen
}

/** Take a snapshot of a compiled Lucid support field in room metres. The
 * renderer measures box half extents to the outside. The room measures to
 * the core and then adds the rounding. Do not flatten cuts or blends into
 * extra solid ground. Both the sensor and the solver use the returned list.
 * Rebuild on physical edits, never on a layer visibility or camera change. */
export function lucidSupports(program) {
  return program.groups.flatMap(({ op, shapes }) => {
    if (op !== 'union') throw RangeError('Unsupported support operation: ' + op)
    return shapes.map(({ type, center, size, quat, round = 0 }) => {
      if (type !== 'box') throw RangeError('Unsupported support shape: ' + type)
      return {
        kind: 'box', at: center.toArray(), turn: quat.toArray(),
        half: size.toArray().map((r) => r - round), round,
      }
    })
  })
}
