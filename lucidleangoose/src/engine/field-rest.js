// Surface patterns fixed to the body (the hair's frame, docs/sdf-materials-20261215.md section 8).
//
// boneQuat: the frame of a round or capped cone: y along its axis, x as near the actor's +x as the axis allows
// (the hinge axis of a tetrapod's or a person's limb). The roll is carried by the bone; it does not depend on
// the swing. (The shortest arc from +y, used before, turns the frame through up to 360 degrees about the axis as
// a limb that hangs down swings past the vertical: the "drill" fault.) Its one singular direction is the actor's
// x axis (a limb that points sideways), which limbs do not reach.
//
// recordRest: per primitive, its frame at rest (the document's channels: the pose at compile), s.rest =
// [o.x, o.y, o.z, carrier, R.x, R.y, R.z, R.w]. At a point p, primitive i carries p back to the rest pose:
// r_i = R_rest_i (conj(R_i) (p - o_i)) + o_rest_i (R_i, o_i its frame now), with the turn R_i conj(R_rest_i) from
// the rest pose to now. A smooth union mixes the parts' r and turn with its join weight (field-shader.js
// hairFrame; the WebGL2 bake hairFrameAt below). Soft parts (a muscle belly, a fat pad: carrier 0) lag and slide
// over their bones, so they do not carry the frame: the skin's pattern follows the rigid parts (bones, hands, the
// trunk); a region of soft parts only takes its first primitive's.
// Outputs: rest (r, the actor's rest pose: Ctx.rest), q (r in the rest frame of the region's first primitive:
// Ctx.q; a one-primitive region's own frame as before) and turn (from q's frame to the actor now: Ctx.turn).
import { Matrix4, Quaternion, Vector3 } from 'three'
import { primitiveDistance } from './field-sample.js'

const basis = new Matrix4(),
  bx = new Vector3(),
  by = new Vector3(),
  bz = new Vector3()

/** q: the bone frame of a unit axis (x, y, z). */
export function boneQuat(q, x, y, z) {
  let s = Math.sqrt(Math.max(0, 1 - x * x))
  if (s > 1e-4) bx.set((1 - x * x) / s, (-x * y) / s, (-x * z) / s)
  else {
    s = Math.sqrt(Math.max(1e-12, 1 - z * z))
    bx.set((-z * x) / s, (-z * y) / s, (1 - z * z) / s)
  }
  by.set(x, y, z)
  bz.crossVectors(bx, by)
  return q.setFromRotationMatrix(basis.makeBasis(bx, by, bz))
}

/** A primitive whose quaternion is a frame of its own (field-shader.js framed: kinds 0, 1, 3, 4, 6, 7). */
export const framed = (s) => s.type === 'ellipsoid' || s.type === 'taper' || s.type === 'box' || s.type === 'torus' || s.type === 'cone' || s.type === 'bell'

const one = new Quaternion(),
  zero = new Vector3()

/** After a program's first pose: each shape's rest record (s.rest). */
export function recordRest(groups) {
  for (const g of groups)
    for (const s of g.shapes) {
      const rest = (s.rest ??= new Float32Array(8))
      const on = framed(s)
      ;(on ? s.center : zero).toArray(rest, 0)
      rest[3] = s.soft ? 0 : 1
      ;(on ? s.quat : one).toArray(rest, 4)
    }
}

const ri = new Quaternion(),
  rr = new Quaternion(),
  ti = new Quaternion(),
  pi = new Vector3()
function primFrame(s, p, r, turn) {
  const x = s.rest
  rr.fromArray(x, 4)
  ri.copy(framed(s) ? s.quat : one)
  r.copy(p)
  if (framed(s)) r.sub(s.center)
  r.applyQuaternion(ti.copy(ri).invert()).applyQuaternion(rr)
  r.x += x[0]
  r.y += x[1]
  r.z += x[2]
  return turn.copy(ri).multiply(rr.invert())
}

/** The frame mixes over this share of a smooth union's join (fewer parts to carry per pixel in the shader). */
export const FRAME_K = 0.25

const r0 = new Quaternion(),
  r0i = new Quaternion()
/**
 * The hair's frame at p in group g (the WebGL2 twin of field-shader.js skinFrame, mixed in surfaceAt): rest (Vector3), q (Vector3),
 * turn (Quaternion), as above; bend (Quaternion, optional) from the rest pose to now.
 */
export function hairFrameAt(g, p, q, turn, rest = pi, bend = null) {
  const shapes = g.shapes
  primFrame(shapes[0], p, rest, turn)
  if (g.op === 'smoothUnion' && shapes.length > 1) {
    const k = g.k * FRAME_K
    let d = 0,
      have = false
    for (let j = 0; j < shapes.length; j++) {
      const s = shapes[j]
      if (!s.rest[3]) continue
      const e = primitiveDistance(s, p)
      if (!have) {
        primFrame(s, p, rest, turn)
        d = e
        have = true
        continue
      }
      const delta = d - e
      const w = k > 0 ? Math.min(1, Math.max(0, 0.5 + (0.5 * delta) / Math.max(k, 1e-12))) : delta > 0 ? 1 : 0
      if (w > 0) {
        primFrame(s, p, q, ti)
        rest.lerp(q, w)
        const sg = turn.x * ti.x + turn.y * ti.y + turn.z * ti.z + turn.w * ti.w < 0 ? -1 : 1
        turn.set(turn.x + (sg * ti.x - turn.x) * w, turn.y + (sg * ti.y - turn.y) * w, turn.z + (sg * ti.z - turn.z) * w, turn.w + (sg * ti.w - turn.w) * w)
      }
      const h = Math.max(0, k - Math.abs(delta))
      d = Math.min(d, e) - (0.25 * h * h) / Math.max(1e-12, k)
    }
    turn.normalize()
  }
  bend?.copy(turn)
  // into the rest frame of the first primitive
  const x = shapes[0].rest
  r0.fromArray(x, 4)
  q.set(rest.x - x[0], rest.y - x[1], rest.z - x[2]).applyQuaternion(r0i.copy(r0).invert())
  turn.multiply(r0)
}
