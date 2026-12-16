// The field actors of a view and the light of each: which programs draw, with which matrix, and the 36-float
// view state each draws with (slots 20-35: flame, beacon, accent, control; field-shader.js reads them as the
// material library's Light, materials.js). Shared by the WebGPU stage (field-gpu.js) and the WebGL2 stage
// (gl-stage.js, field-material-gl.js), so both stages light a field alike. docs/sdf-materials-20261215.md.
import { Matrix4, Vector3 } from 'three'
import { characterState } from './field-character.js'
import { fleetState } from './field-fleet.js'
import { waterState } from './field-water.js'

// Explicit programs can be standalone effects (such as a flying lure), or
// refer to a scene actor. The scene hierarchy owns that actor's visibility
// and transform, including when multiple instances share the same program.
const animalPoint = new Vector3()
export function fieldActors(view) {
  const standalone = new Set(view.programs)
  const actors = []
  // A mirrored projection (a reflected view's projection with x negated) flips every actor's winding as a mirrored
  // matrix does. (Not the determinant: a perspective projection's is negative unmirrored too.)
  const pe = view.camera.projectionMatrix.elements
  const viewFlip = pe[0] * pe[5] < 0
  view.scene.traverse((object) => {
    const program = object.program
    if (!program?.groups) return
    standalone.delete(program)
    if (!view.camera.layers.test(object.layers)) return
    // light: a group's own light model (userData.fieldLight: a placed cave, worlds/placed.js), for every field in it.
    // water: a group whose fields are in water (userData.fieldWater: the surface's y in that group's frame).
    let light = null,
      water = null
    for (let parent = object; parent; parent = parent.parent) {
      if (!parent.visible) return
      light ??= parent.userData.fieldLight ?? null
      if (!water && parent.userData.fieldWater) water = { group: parent, surface: parent.userData.fieldWater.surface ?? 0 }
    }
    // Many instances of one program in one draw (field-fleet.js): the poses carry the transforms.
    const fleet = object.fieldFleet
    if (fleet) {
      // a fleet's poses carry its parents' transform (a mirrored scene: Earth -1, moglob.js world.mirror)
      object.updateWorldMatrix(true, false)
      if (fleet.count) actors.push({ program, fleet, object, flipped: object.matrixWorld.determinant() < 0 !== viewFlip })
      return
    }
    object.updateWorldMatrix(true, false)
    const matrix = object.matrixWorld
    const species = object.lucidDocument?.meridianWorld
    const animal =
      species === 'fox'
        ? 1
        : species === 'gull'
          ? 2
          : species === 'brambleStreet' && view.world.bramble
            ? 3
            : 0
    // Past 120 metres, use only the instanced flock. Avoid dispatching
    // hundreds of analytic surfaces for animals a few pixels across.
    if (
      animal &&
      view.world.wildlife &&
      view.eye.distanceToSquared(object.getWorldPosition(animalPoint)) > 144
    )
      return
    const det = matrix.determinant()
    if (det !== 0) actors.push({ program, matrix, animal, light, water, object, flipped: det < 0 !== viewFlip })
  })
  for (const program of standalone) {
    const matrix = program === view.lureProgram ? view.actor?.matrixWorld : undefined
    actors.push({ program, matrix, flipped: viewFlip })
  }
  return actors.filter(({ program }) => (program.visibleGroups ?? program.groups).length > 0)
}

/**
 * The state every actor of a view starts from (slots 19-35): the caldera's fire, lure and crystal light or
 * the patrol's (env 1, 2), Crumble's place (env 2), economy and the pixel footprint (slot 33). view: the
 * stage's view (world.fieldView() merged in); height: the target's height in pixels.
 */
export function baseFieldState(state, view, economy, height) {
  const world = view.world
  const outdoors = view.environment === 'caldera'
  const patrol = view.environment === 'docklands'
  state.fill(0)
  if (outdoors || patrol) {
    view.mouth.toArray(state, 20)
    state[23] = view.shadow ? 0.19 + view.pose.fire * 6.2 : 0
    view.lure.pos.toArray(state, 24)
    state[27] = view.showLure && view.lure.visible ? 1 : 0
    state.set(view.crystal ?? [0.04, 0.77, 1], 28)
    state[32] = patrol ? 2 : 1
    state[34] = world.patrol?.yaw ?? 0
  }
  if (world.crumble) {
    state[32] = 2
    state[34] = world.crumble.yaw
  }
  state[19] = economy ? 1 : 0
  state[33] = Math.max(0.000045, (economy ? 0.255 : 0.115) / height)
  return state
}

/**
 * The state one actor (an entry of fieldActors) draws with: `state` itself, or `out` filled from it. A fleet
 * takes its light in env 5 (field-fleet.js); an animal its own frame (env 2, 3 when sparring); the character
 * of world.crumble or of an object's userData.fieldCharacter the world's light (env 4, field-character.js); a body in water the water's (env 7,
 * field-water.js). The eye and sun are actor-local: Squibb's
 * mouth and crystal light must never leak into unrelated fields.
 */
export function actorFieldState(out, state, actor, { world, eye, camera, height }) {
  const { program, matrix, fleet, animal } = actor
  if (fleet) return fleetState(out, state, fleet.light)
  if (animal) {
    out.set(state)
    out.fill(0, 20, 32)
    out[32] = world.sparring ? 3 : 2
    out[34] = matrix ? Math.atan2(matrix.elements[8], matrix.elements[10]) : 0
    out[35] = animal
    return out
  }
  if (actor.light && matrix) return caveState(out, state, actor.light(eye), matrix)
  if (actor.water && matrix) return waterState(out, state, { world, water: actor.water, matrix })
  // a field character: Crumble, or any field whose object names its character (userData.fieldCharacter: the
  // slow lorises of worlds/loris.js and their branches)
  const character = world.crumble?.fieldProgram && program === world.crumble.fieldProgram ? world.crumble : actor.object?.userData.fieldCharacter
  if (character) {
    out.set(state)
    return characterState(out, { world, actor: character, matrix, eye, camera, height })
  }
  return state
}

const lightPoint = new Vector3(),
  lightInverse = new Matrix4()
/**
 * Env 6, a cave (materials.js): `out` is `state` with a group's cave light (worlds/placed.js fieldLight) moved into
 * the frame of `matrix`: the flame and the beacon (positions in world units, powers in world units squared, scaled
 * to the field's units), the opening (its centre on the ground in world units and its radius: slots 28-31) and the
 * sun (a world direction: its azimuth and the sine of its elevation in the field's frame, slots 34 and 35).
 */
export function caveState(out, state, light, matrix) {
  out.set(state)
  lightInverse.copy(matrix).invert()
  // local units a world unit (the lights fall off with the square of the distance)
  const k = Math.abs(lightInverse.determinant()) ** (1 / 3)
  lightPoint.copy(light.flame.position).applyMatrix4(lightInverse).toArray(out, 20)
  out[23] = light.flame.power * k * k
  lightPoint.copy(light.beacon.position).applyMatrix4(lightInverse).toArray(out, 24)
  out[27] = light.beacon.power * k * k
  lightPoint.copy(light.opening.position).applyMatrix4(lightInverse).toArray(out, 28)
  out[31] = light.opening.radius * k
  lightPoint.copy(light.sun).transformDirection(lightInverse)
  out[32] = 6
  // the beacon's and the flame's own colours (materials.js: 4 bits a channel, beacon 4096 + flame), or 0 for the
  // lava's
  const n4 = (c) => (c ? Math.round(15 * Math.min(1, c[0])) * 256 + Math.round(15 * Math.min(1, c[1])) * 16 + Math.round(15 * Math.min(1, c[2])) : 0)
  out[33] = n4(light.beacon.color) * 4096 + n4(light.flame.color)
  out[34] = Math.atan2(lightPoint.x, lightPoint.z)
  out[35] = lightPoint.y
  return out
}
