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
  const b = await (await get(`hand-${form}.bin?v=3`)).arrayBuffer(), d = new DataView(b), n = d.getUint32(4, true), m = d.getUint32(8, true)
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
  // CMC frames take palm-local metres to world. Slot 16 used to repeat
  // the wrist. Use it for the hypothenar pad and follow both moving MCPs.
  const arch = bones.arch?.map(ray => ray.clone().multiply(new T.Matrix4().makeTranslation(-at[0],-at[1],-at[2])))
  for (let i = 0; i < 16; i++) { const z = zero[i + 16 * side], rest = A.copy(z).invert(); put(M, o + 12 * i, B.multiplyMatrices(bones[i], rest)); if (!i) { put(M, o + 192, arch?.[1] ?? B); continue }
    // Half bone: half of the turn against the bone before it, about the same joint.
    const up = i % 3 === 1 ? 0 : i - 1, r0 = (i === 7 ? arch?.[0] : i === 10 ? arch?.[1] : null) ?? new T.Matrix4().multiplyMatrices(bones[up], A.copy(zero[up + 16 * side]).invert()); qa.setFromRotationMatrix(r0); qb.setFromRotationMatrix(B); qa.slerp(qb, .5)
    P.setFromMatrixPosition(z).negate().applyQuaternion(qa).add(V([bones[i].elements[12], bones[i].elements[13], bones[i].elements[14]])); put(M, o + 192 + 12 * i, B.compose(P, qa, S)) }
}
const D = Math.PI / 180, turnX = (m, a) => m.multiply(new T.Matrix4().makeRotationX(a)), I = new T.Matrix4()
const frame = (i, k) => { const { at, r } = FRAMES[i]; return new T.Matrix4().set(r[0], r[1], r[2], at[0] * k, r[3], r[4], r[5], at[1] * k, r[6], r[7], r[8], at[2] * k, 0, 0, 0, 1) }
/** One finger in the palm frame of a right hand, bent by the angles (rad) of knuckle, middle and end joint: three bones. side: turn of the first joint to the side. */
function finger(f, k, a, side = 0) { const o = []; let m = I; for (let i = 0; i < 3; i++) { const z = frame(3 * f + i, k); m = m.clone().multiply(i ? new T.Matrix4().makeTranslation(0, -FRAMES[3 * f + i - 1].long * k, 0) : z); if (!i && side) m.multiply(new T.Matrix4().makeRotationZ(side)); turnX(m, a[i]); o.push(m) } return o }
/** Angles of a finger whose line from knuckle to tip is bent by t (rad). The three joints share the bend (a choice). */
export const share = t => { const p = 26 * D + .3 * Math.max(0, t - 17.5 * D), d = .6 * p; return [t - .495 * p - .2 * d, p, d] }
/** Relaxed angles, near those of the real hand (hands.md), degrees: knuckle, middle and end joint from the index to the little finger, then the thumb. */
const REST = [0, 1, 2, 3].map(f => [24 + 5 * f, 31 + 3 * f, 11 + f].map(a => a * D)), THUMB = [18, 8, 10].map(a => a * D)
/** A hanging thumb lies about 10 mm from the index finger: its root turns this much towards it (rad). At 0 the gap is 20 to 29 mm and the hand looks as if it holds a cup. */
const BESIDE = -9 * D
/** Room for the thumb of the present body: root forward, root to the side, bend (rad). */
const LOW = [-25, -40, -8].map(a => a * D), HIGH = [60, 40, 75].map(a => a * D)
const thumb = (k, [bow, side, bend]) => finger(4, k, [bow, THUMB[1] + .7 * bend, THUMB[2] + bend], side), end = (m, l) => new T.Vector3(0, -l, 0).applyMatrix4(m)
/** The tip of the thumb stays on the palm side of the palm and the fingers: the digits of the present body are two, and its thumb goes between them. p: tip (m), moved in place. */
function before(p, o, k) {
  const lines = [0, 1, 2, 3].flatMap(f => [{ a: V(FRAMES[3 * f].at).multiplyScalar(.1 * k), b: V(FRAMES[3 * f].at).multiplyScalar(k), n: new T.Vector3(0, 0, -1), x: new T.Vector3(1, 0, 0), r: .012 * k }, ...[1, 2, 3].map(i => { const m = o[3 * f + i], fr = FRAMES[3 * f + i - 1]; return { a: end(m, 0), b: end(m, fr.long * k), n: new T.Vector3(0, 0, -1).transformDirection(m), x: new T.Vector3(1, 0, 0).transformDirection(m), r: fr.thick * k } })])
  for (let turn = 0; turn < 3; turn++) { let least = 1e9, best = null; for (const l of lines) { const u = l.b.clone().sub(l.a), t = clamp(p.clone().sub(l.a).dot(u) / u.lengthSq()), w = p.clone().sub(l.a).addScaledVector(u, -t), far = w.length() - l.r; if (far < least && Math.abs(w.dot(l.x)) < l.r + .012 * k) { least = far; best = { l, w } } }
    if (!best) break; const need = best.l.r + FRAMES[14].thick * k - best.w.dot(best.l.n); if (need <= 0) break; p.addScaledVector(best.l.n, need) }
  return p
}
/** Bow, side and bend of the thumb so that its tip is at p (m), as near to the relaxed thumb as its room lets it: damped least squares. */
function reach(p, k) {
  const q = [THUMB[0], 0, 0], tip = v => end(thumb(k, v)[2], FRAMES[14].long * k)
  for (let n = 0; n < 7; n++) { const at = tip(q), e = p.clone().sub(at); if (e.lengthSq() < 1e-8) break
    const J = [0, 1, 2].map(i => { const v = [...q]; v[i] += .02; return tip(v).sub(at).multiplyScalar(50) }), damp = 1e-5 * k * k, A = new T.Matrix3().set(...J.flatMap((a, i) => J.map((b, j) => a.dot(b) + (i === j ? damp : 0)))), d = V(J.map(a => a.dot(e))).applyMatrix3(A.invert())
    q.forEach((v, i) => { q[i] = clamp(v + clamp(d.getComponent(i), -.6, .6), LOW[i], HIGH[i]) }) }
  return q }
/** The 16 bones of a hand of the present body (body 2), in its palm frame, right hand: bend of the two digits (rad) and the tip of its thumb. The digits of that body stand for index, and middle with ring and little finger. use: 0, no hand is in use and it rests as relaxed() does; 1, it lies on the simulated digits. */
/** @deprecated Frozen two-finger studies only. Do not use for Ana. */
export function two(k, index, second, tip, shift, use = 1) {
  const mix = (a, b) => a + (b - a) * use, o = [new T.Matrix4()], held = [new T.Matrix4()]; for (let f = 0; f < 4; f++) { const a = share(f ? second : index); o.push(...finger(f, k, REST[f].map((v, i) => mix(v, a[i])))); held.push(...finger(f, k, a)) }
  o.push(...thumb(k, use > 0 ? reach(before(V(tip).sub(shift), held, k), k).map((v, i) => mix([THUMB[0], BESIDE, 0][i], v)) : [THUMB[0], BESIDE, 0])); for (const x of o) { x.elements[12] += use * shift.x; x.elements[13] += use * shift.y; x.elements[14] += use * shift.z } return o
}
/** A relaxed hand in the palm frame (right hand), also for the left hand of body 2, which has no joints. more: the knuckles bend so much more (rad); two hands of a person never rest quite the same. */
export const relaxed = (k, more = 0) => [new T.Matrix4(), ...REST.flatMap((a, f) => finger(f, k, [a[0] + more, a[1], a[2]])), ...thumb(k, [THUMB[0] + more, BESIDE, 0])]
/** The mirror image of right-hand bones, for the left hand. */
export const mirror = o => o.map(m => m.clone().premultiply(flip).multiply(flip))
