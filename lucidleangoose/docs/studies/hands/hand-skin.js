// The skin of both hands with finger bones: hand-F.bin and hand-M.bin (scripts/build-hand-skin.py) in place of the hands of the body mesh.
// Used by ../rummage/figure.js for the present body (two digits and a thumb) and for the real hands (body 3). Record: docs/people-body/hands.md.
import * as T from '../../../../trees/vendor/three.module.min.js'
import { at as place } from '../faces/where.js'
const base = import.meta.url, files = {}
export const PARTS = 32 // for each hand: palm, 12 finger bones, 3 thumb bones, and the half bone at each joint
const CUT = 8000, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** The bones of the straight hand (hand-frames.json, from `hand3 frames`): place in the palm frame (m, hand of Ana), rotation rows, length, radius. */
export let FRAMES
const get = async f => { const r = await fetch(place(f, base)); if (!r.ok) throw Error('hands'); return r }
/** Load FRAMES. */
export const frames = async () => { FRAMES ??= await (await get('hand-frames.json?v=1')).json() }
export const hands = form => files[form] ??= (async () => {
  await frames()
  const b = await (await get(`hand-${form}.bin?v=2`)).arrayBuffer(), d = new DataView(b), n = d.getUint32(4, true), m = d.getUint32(8, true)
  return { n, raw: new Uint8Array(b, 12, 40 * n), tri: new Uint32Array(b.slice(12 + 40 * n, 12 + 40 * n + 4 * m)) } })()
/** Take the old hands out of a body mesh (LGH1 bytes, 24 for each vertex) and put the new ones in. More: straight hand, share, bones and weights of each vertex from `start`. */
export function swap(bytes, indices, h) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), start = bytes.byteLength / 24
  const old = i => d.getInt16(24 * i + 2, true) < CUT && bytes[24 * i + 20] > 160 && Math.abs(d.getInt16(24 * i + 6, true)) < 18, list = []
  for (let j = 0; j < indices.length; j += 3) if (!(old(indices[j]) && old(indices[j + 1]) && old(indices[j + 2]))) list.push(indices[j], indices[j + 1], indices[j + 2])
  const all = new Uint8Array(bytes.byteLength + 24 * h.n), tri = new Uint32Array(list.length + h.tri.length); all.set(bytes); tri.set(list); for (let i = 0; i < h.tri.length; i++) tri[list.length + i] = h.tri[i] + start
  for (let i = 0; i < h.n; i++) all.set(h.raw.subarray(40 * i, 40 * i + 24), bytes.byteLength + 24 * i)
  const r = new DataView(h.raw.buffer, h.raw.byteOffset), at = i => { const o = 40 * (i - start) + 24; return { s: [0, 2, 4].map(k => r.getInt16(o + k, true) / 1e5), h: h.raw[o + 6] / 255, w: [0, 1, 2, 3].map(k => [h.raw[o + 8 + k], h.raw[o + 12 + k] / 255]) } }
  return { bytes: all, indices: tri, start, at }
}
const V = a => new T.Vector3(...a), flip = new T.Matrix4().makeScale(1, 1, -1)
/** Matrices (12 numbers each, from place o in M) that move a point of the straight hand, at rest at `at` with scale k, with the 16 bones. bones: T.Matrix4 in the world, palm first. */
const zero = [], A = new T.Matrix4(), B = new T.Matrix4(), qa = new T.Quaternion(), qb = new T.Quaternion(), S = new T.Vector3(1, 1, 1), P = new T.Vector3()
function put(M, o, m) { const e = m.elements; for (let i = 0; i < 3; i++) M.set([e[i], e[4 + i], e[8 + i], e[12 + i]], o + 4 * i) }
export function pose(M, o, bones, side, at, k) {
  for (let i = 0; i < 16; i++) { // the straight hand at rest, in the same space as the points of the mesh
    const m = zero[i + 16 * side] ??= new T.Matrix4(), f = FRAMES[i - 1]; if (!i) m.identity(); else { const r = f.r; m.set(r[0], r[1], r[2], f.at[0] * k, r[3], r[4], r[5], f.at[1] * k, r[6], r[7], r[8], f.at[2] * k, 0, 0, 0, 1); if (side) m.premultiply(flip).multiply(flip) }
    m.elements[12] += at[0]; m.elements[13] += at[1]; m.elements[14] += at[2] }
  for (let i = 0; i < 16; i++) { const z = zero[i + 16 * side], rest = A.copy(z).invert(); put(M, o + 12 * i, B.multiplyMatrices(bones[i], rest)); if (!i) { put(M, o + 192, B); continue }
    // Half bone: half of the turn against the bone before it, about the same joint.
    const up = i % 3 === 1 ? 0 : i - 1, r0 = new T.Matrix4().multiplyMatrices(bones[up], A.copy(zero[up + 16 * side]).invert()); qa.setFromRotationMatrix(r0); qb.setFromRotationMatrix(B); qa.slerp(qb, .5)
    P.setFromMatrixPosition(z).negate().applyQuaternion(qa).add(V([bones[i].elements[12], bones[i].elements[13], bones[i].elements[14]])); put(M, o + 192 + 12 * i, B.compose(P, qa, S)) }
}
const D = Math.PI / 180, turnX = (m, a) => m.multiply(new T.Matrix4().makeRotationX(a)), I = new T.Matrix4()
const frame = (i, k) => { const { at, r } = FRAMES[i]; return new T.Matrix4().set(r[0], r[1], r[2], at[0] * k, r[3], r[4], r[5], at[1] * k, r[6], r[7], r[8], at[2] * k, 0, 0, 0, 1) }
/** One finger in the palm frame of a right hand, bent by the angles (rad) of knuckle, middle and end joint: three bones. */
function finger(f, k, a) { const o = []; let m = I; for (let i = 0; i < 3; i++) { const z = frame(3 * f + i, k); m = m.clone().multiply(i ? new T.Matrix4().makeTranslation(0, -FRAMES[3 * f + i - 1].long * k, 0) : z); turnX(m, a[i]); o.push(m) } return o }
/** Angles of a finger whose line from knuckle to tip is bent by t (rad). The three joints share the bend (a choice). */
export const share = t => { const p = 26 * D + .3 * Math.max(0, t - 17.5 * D), d = .6 * p; return [t - .495 * p - .2 * d, p, d] }
const bone = (p, dir, back) => { const y = dir.clone().normalize().negate(), z = back.clone().addScaledVector(y, -back.dot(y)).normalize(), x = new T.Vector3().crossVectors(y, z); return new T.Matrix4().makeBasis(x, y, z).setPosition(p) }
/** The 16 bones of a hand of the present body (body 2), in its palm frame, right hand: bend of the two digits (rad), base and tip of its thumb. The digits of that body stand for index, and middle with ring and little finger. */
export function two(k, index, second, base, tip, shift) {
  const o = [new T.Matrix4()]; for (let f = 0; f < 4; f++) o.push(...finger(f, k, share(f ? second : index)))
  // Thumb: the near bone points at the base of the simulated thumb, and the two others bend so that the tip is at its tip.
  const root = V(FRAMES[12].at).multiplyScalar(k), b = V(base).sub(shift), t = V(tip).sub(shift), away = b.clone().sub(root).normalize(), m = root.clone().addScaledVector(away, FRAMES[12].long * k), u = t.clone().sub(m), l = u.length(), p = FRAMES[13].long * k, e = FRAMES[14].long * k
  const back = V([.25, .3, -1]); back.addScaledVector(u, -back.dot(u) / (l * l)).normalize(); u.normalize(); const c = clamp((p * p + l * l - e * e) / (2 * p * l), -1, 1), dir = u.clone().multiplyScalar(c).addScaledVector(back, Math.sqrt(1 - c * c)), j = m.clone().addScaledVector(dir, p)
  o.push(bone(root, away, V([.7, .4, -.5])), bone(m, dir, back), bone(j, t.sub(j), back)); for (const x of o) { x.elements[12] += shift.x; x.elements[13] += shift.y; x.elements[14] += shift.z } return o
}
/** A relaxed hand in the palm frame (right hand): for the left hand of body 2, which has no joints. Angles near the relaxed angles of the real hand (hands.md). */
export function relaxed(k) { const o = [new T.Matrix4()]; for (let f = 0; f < 4; f++) o.push(...finger(f, k, [24 + 5 * f, 31 + 3 * f, 11 + f].map(a => a * D))); return [...o, ...finger(4, k, [18, 8, 10].map(a => a * D))] }
/** The mirror image of right-hand bones, for the left hand. */
export const mirror = o => o.map(m => m.clone().premultiply(flip).multiply(flip))
