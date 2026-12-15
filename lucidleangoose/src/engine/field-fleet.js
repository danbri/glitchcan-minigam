// Instanced fields: one compiled field program (field-program.js), many
// transforms, one draw. The renderer (field-gpu.js) finds an Object3D with
// `program` and `fieldFleet`, packs one pose per instance (the instance's own
// view and eye, its turn to the world, its light) into a storage buffer and
// draws regions x instances proxies with the entry points proxyMany/marchMany
// (portable: quadMany/traceMany) of field-shader.js. Shapes, Boolean regions
// and their ray intervals are uploaded and prepared once for all instances.
// Use: vehicle-sdf.js (cabs and robotaxis). Design: docs/vehicles-20261215.md, section 8.
import { Group, Matrix4, Quaternion, Vector3 } from 'three'

/** Floats before the poses: lot (regions per instance, instance count, 2 unused) as u32. */
export const FLEET_HEADER = 4
/** Floats per pose: vp 16, eye 4, turn 4, light 4 (+ rays 16 in the portable pass). */
export const poseFloats = (portable) => (portable ? 44 : 28)

const local = new Matrix4(),
  inverse = new Matrix4(),
  rays = new Matrix4(),
  e = new Vector3(),
  t = new Vector3(),
  s = new Vector3(),
  q = new Quaternion()

/**
 * Write the poses of a fleet (fleetObject().fieldFleet) after its view(vp, eye) call. Returns the count.
 * Products with the instance matrix are formed in doubles, so a field far from the origin stays exact.
 */
export function packFleet(out, fleet, portable = false) {
  const n = Math.min(fleet.count, fleet.capacity)
  const stride = poseFloats(portable)
  for (let i = 0; i < n; i++) {
    const m = fleet.matrices[i]
    const o = FLEET_HEADER + i * stride
    local.multiplyMatrices(fleet.vp, m).toArray(out, o)
    inverse.copy(m).invert()
    e.copy(fleet.eye).applyMatrix4(inverse).toArray(out, o + 16)
    out[o + 19] = 0
    m.decompose(t, q, s)
    out[o + 20] = q.x
    out[o + 21] = q.y
    out[o + 22] = q.z
    out[o + 23] = q.w
    for (let k = 0; k < 4; k++) out[o + 24 + k] = fleet.lights[4 * i + k]
    if (portable) rays.makeTranslation(-e.x, -e.y, -e.z).multiply(inverse.copy(local).invert()).toArray(out, o + 28)
  }
  return n
}

/**
 * The view state of a fleet's draw (36 floats, field-gpu.js): the camera's, with env 5 (hard surfaces,
 * field-shader.js hardSurface) and the light: 20-22 the zenith colour, 24-26 the sun (world frame),
 * 28-30 the direct light, 31 the sky light, 35 the night level (light.night).
 */
export function fleetState(out, base, light) {
  out.set(base)
  out.fill(0, 20, 36)
  out[33] = base[33]
  out.set(light.zenith, 20)
  out.set(light.sun, 24)
  out.set(light.key, 28)
  out[31] = light.ambient
  out[32] = 5
  // control.w: the night level (0 day .. 1 night; Ctx.species in env 5)
  out[35] = light.night ?? 0
  return out
}

/** A day light for a fleet until its owner sets one (vehicle-sdf.js fleetLight). */
export const DAY_LIGHT = Object.freeze({ sun: [0.52, 0.72, 0.46], key: [1.25, 1.17, 1.02], ambient: 1, zenith: [0.22, 0.42, 0.72] })

/**
 * An Object3D that draws `capacity` instances of `program`. Set fieldFleet.count, matrices[i] (each
 * instance's world matrix) and lights[4 i] (x: the lamps' level) each frame. The WebGL2 stage bakes the
 * program once and draws the bake instanced with the same poses (gl-stage.js, field-material-gl.js).
 */
export function fleetObject(program, capacity, name = 'Field fleet') {
  const object = new Group()
  object.name = name
  object.program = program
  object.fieldFleet = {
    capacity,
    count: 0,
    matrices: Array.from({ length: capacity }, () => new Matrix4()),
    lights: new Float32Array(4 * capacity),
    light: DAY_LIGHT,
    vp: new Matrix4(),
    eye: new Vector3(),
    view(vp, eye) {
      this.vp.copy(vp)
      this.eye.copy(eye)
    },
  }
  return object
}
