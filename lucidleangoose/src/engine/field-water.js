// The light of a field body in water (env 7 in field-shader.js and materials.js, the gel finishes jelly, gel and
// frill): the water's extinction and its surface's height in the actor's frame, the world's sun turned into that
// frame, its direct and sky light, the time for caustics and the night level for the body's own glow. Slots of
// the 36-float view state (field-actors.js): 20-22 sigma per actor unit (rgb), 23 the surface's y in the actor's
// frame, 24-26 the sun's direction, 27 the time (s), 28-30 the sun's light (rgb), 31 the sky's, 32 = 7, 33 kept
// (the pixel footprint), 34 yaw, 35 the night level 0..1. The water's optics come from the compositor
// (world.water: looks.js waterSettings, the layers node's water), else the dock's. A group marks its fields
// as in water with userData.fieldWater (worlds/placed.js): { surface } the surface's y in that group's frame.
// Docs: docs/gpu-soft-physics-20261215.md, section 11.
import { Matrix4, Vector3 } from 'three'
import { lightAt } from './sun-sky.js'
import { waterSettings } from './looks.js'

const DAY_KEY = [0.86, 0.78, 0.64],
  MOON_KEY = [0.05, 0.065, 0.1]
const sun = new Vector3(),
  place = new Vector3(),
  point = new Vector3(),
  inverse = new Matrix4()
const DOCK = waterSettings('dock', 'day')

/**
 * out: `state` with the water light of an actor. water: { group, surface } (the group that holds the surface's
 * frame and the surface's y in it); matrix: the actor's world matrix (actor units to world units).
 */
export function waterState(out, state, { world, water, matrix }) {
  out.set(state)
  const optics = world.water ?? DOCK
  inverse.copy(matrix).invert()
  // world units a local unit (the anchor scales metres to world units)
  const scale = Math.hypot(matrix.elements[0], matrix.elements[1], matrix.elements[2]) || 1
  const metresPerWorld = world.globe?.scale ? 1 / world.globe.scale : 1
  const metresPerLocal = scale * metresPerWorld
  for (let i = 0; i < 3; i++) out[20 + i] = optics.sigma[i] * metresPerLocal
  // the surface: the water group's plane y = surface, at the actor's place, in the actor's frame
  place.setFromMatrixPosition(matrix)
  water.group.updateWorldMatrix(true, false)
  point.set(0, water.surface ?? 0, 0).applyMatrix4(water.group.matrixWorld)
  point.x = place.x
  point.z = place.z
  out[23] = point.applyMatrix4(inverse).y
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
    if (preset.night) {
      key = 0
      sky = 0.16
    }
  }
  sun.transformDirection(inverse)
  sun.toArray(out, 24)
  out[27] = (performance.now() / 1000) % 1000
  for (let i = 0; i < 3; i++) out[28 + i] = DAY_KEY[i] * key + MOON_KEY[i] * (1 - key)
  out[31] = sky
  out[32] = 7
  out[34] = 0
  out[35] = 1 - Math.min(1, key * 4)
  return out
}
