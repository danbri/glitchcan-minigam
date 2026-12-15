import { Vector3 } from 'three'
import { lightAt } from './sun-sky.js'

// The light of one field character (env 4 in field-shader.js shade, finish
// 'hair'): the world's sun turned into the actor's frame, its direct and sky
// light (sun-sky.js lightAt on a globe; the preset or a default elsewhere), a
// round lantern in the actor's frame, and the fur detail level from the actor's
// size on screen (no displacement or fine fur when it is small).
// Slots of the 36-float view state (field-gpu.js): 20-23 lantern xyz and
// intensity, 24-26 sun direction, 27 detail 0..1, 28-30 direct light, 31 sky
// light, 32 = 4, 34 yaw. Docs: docs/crumble-makeover-20261215.md.
const up = new Vector3(0, 1, 0),
  sun = new Vector3(),
  place = new Vector3()
const DAY_KEY = [0.86, 0.78, 0.64],
  MOON_KEY = [0.05, 0.065, 0.1]
const smooth = (x, a, b) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Pixel height of an actor of `size` metres (world units `scale` per metre) at the eye. */
export function screenHeight(eye, actorPoint, size, camera, height) {
  const d = Math.max(1e-6, eye.distanceTo(actorPoint))
  const fov = ((camera.fov ?? 50) * Math.PI) / 180
  return (size / d) * (height / (2 * Math.tan(fov / 2)))
}

/** Fur detail from the figure's height on screen in pixels: 0 below 400 px, 1 from 900 px (close-ups only). */
export const furDetail = (pixels) => smooth(pixels, 400, 900)

export function characterState(state, { world, actor, matrix, eye, camera, height }) {
  const yaw = actor.yaw ?? 0
  matrix ? place.setFromMatrixPosition(matrix) : place.set(0, 0, 0)
  const light = world.globe ? lightAt(world.globe, world.sky, place) : null
  const preset = world.preset ?? {}
  let key = 1,
    sky = 0.62
  if (light) {
    sun.fromArray(light.sun)
    key = light.key
    sky = 0.1 + 0.52 * light.ambient
  } else {
    sun.fromArray(preset.sun ?? [0.62, 0.55, 0.56])
    if (preset.night || actor.night) {
      key = 0
      sky = 0.16
    }
  }
  sun.normalize().applyAxisAngle(up, -yaw)
  sun.toArray(state, 24)
  // The moon (a cool, weak key from the same side) keeps the form at night.
  for (let i = 0; i < 3; i++) state[28 + i] = DAY_KEY[i] * key + MOON_KEY[i] * (1 - key)
  state[31] = sky
  const lamp = actor.light
  if (lamp) for (let i = 0; i < 4; i++) state[20 + i] = lamp[i] * (i === 3 ? 1 + 1.6 * (1 - key) : 1)
  else state.fill(0, 20, 24)
  const scale = matrix ? Math.hypot(matrix.elements[0], matrix.elements[1], matrix.elements[2]) : 1
  const pixels = screenHeight(eye, place, (actor.height ?? 22) * scale, camera, height)
  state[27] = actor.far ? 0 : furDetail(pixels)
  state[32] = 4
  state[34] = yaw
  // the character's height (m): the hair finish scales its pattern and depth by it (materials.js hair)
  state[35] = actor.height ?? 0
  return state
}
