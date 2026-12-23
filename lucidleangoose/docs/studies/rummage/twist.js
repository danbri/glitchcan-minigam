// The skin of an arm turns little by little along the arm, as in a person. Without this, all of the turn is at the shoulder or the elbow,
// and the mesh looks wrung there. Each arm part gets some extra bones: the solved link, turned back by a share of its turn. Used by ana.js
// here and in ../ana-push/. The solved pose does not change.
import * as T from '../../../../trees/vendor/three.module.min.js'
const [CHEST, UPPER, FORE, PALM, LUPPER, LFORE] = [1, 2, 3, 4, 8, 9], NB = 17, STEPS = 7
export const PARTS = [[UPPER, CHEST, 0], [LUPPER, CHEST, 0], [FORE, UPPER, 1], [LFORE, LUPPER, 1]], BONES = NB + PARTS.length * STEPS, ELBOWS = BONES + 65 // the two elbow bones come after the hands (2 x 32) and the left palm: the layer files of the body have the old numbers
const clamp = v => Math.min(1, Math.max(0, v))
/** Bones and weights for a mesh point at height y (rest pose, m) that follows arm link b with weight f. ends: height of the top and the end of that link. */
export function spread(b, f, y, top, end) { const n = PARTS.findIndex(p => p[0] === b), k = clamp((top - y) / (top - end)) * (STEPS - 1), i = Math.min(STEPS - 2, Math.floor(k)); return [[NB + n * STEPS + i, f * (1 - k + i)], [NB + n * STEPS + i + 1, f * (k - i)]] }
/** Bones and weights of a point of arm n (0 right, 1 left) with weight f. The elbow has a bone of its own that turns by half of the bend: with only two bones the sleeve loses its width there. */
export function bend(n, f, y, rest) {
  const top = rest[UPPER][1], el = rest[FORE][1], h = y - el, fore = soft((.050 - h) / .085), low = Math.max(0, 2 * fore - 1), up = Math.max(0, 1 - 2 * fore), mid = 1 - low - up // choice: the bend is from 5.0 cm above to 3.5 cm below the joint
  return [...(up ? spread([UPPER, LUPPER][n], f * up, y, top, el) : []), ...(low ? spread([FORE, LFORE][n], f * low, y, el, rest[PALM][1]) : []), [ELBOWS + n, f * mid]].filter(b => b[1] > 0)
}
const soft = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t) }
const MID = [1, -1].map(s => new T.Vector3(.6634, -.5567, .5 * s)), X = new T.Vector3(1, 0, 0), v = new T.Vector3(), d = new T.Vector3(), q = new T.Quaternion()
// Turn of the upper arm about its axis, against the shortest swing from the middle of the reach (as d3/human.rs).
function turned(r, s) { d.set(-r[1], -r[4], -r[7]); q.setFromUnitVectors(MID[s], d); v.copy(X).applyQuaternion(q); const x = [r[0], r[3], r[6]], c = [v.y * x[2] - v.z * x[1], v.z * x[0] - v.x * x[2], v.x * x[1] - v.y * x[0]]; return Math.atan2(-(c[0] * d.x + c[1] * d.y + c[2] * d.z), v.x * x[0] + v.y * x[1] + v.z * x[2]) }
const START = [0, 1].map(s => turned([1, 0, 0, 0, 1, 0, 0, 0, 1], s))
/** Fill the extra bones. M: 12 numbers for each bone (3 rows of rotation and shift, for rest-pose points). rot(b): the 9 rotation numbers of link b, by rows. at(b): its joint in the rest pose. */
export function turn(M, rot, at) { PARTS.forEach(([b, u, fore], n) => {
  const R = rot(b), Q = rot(u), r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(Q[i] * R[j] + Q[3 + i] * R[3 + j] + Q[6 + i] * R[6 + j])
  let a = fore ? Math.atan2(-r[6], r[8]) : turned(r, n) - START[n]; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI
  const p = at(b); for (let k = 0; k < STEPS; k++) { const g = a * (k / (STEPS - 1) - 1), s = Math.sin(g), c = Math.cos(g), o = 12 * (NB + n * STEPS + k)
    for (let i = 0; i < 3; i++) { const m = 12 * b + 4 * i, [x, y, z, t] = M.slice(m, m + 4), nx = x * c - z * s, nz = x * s + z * c; M[o + 4 * i] = nx; M[o + 4 * i + 1] = y; M[o + 4 * i + 2] = nz; M[o + 4 * i + 3] = t + (x - nx) * p[0] + (z - nz) * p[2] } } })
  for (const n of [0, 1]) { const u = 12 * (NB + n * STEPS + STEPS - 1), f = 12 * (NB + (n + 2) * STEPS), o = 12 * (ELBOWS + n), p = at([FORE, LFORE][n]); A.setFromRotationMatrix(rows(M, u)); q.setFromRotationMatrix(rows(M, f)); A.slerp(q, .5); W.makeRotationFromQuaternion(A) // the joint stays at its place
    for (let i = 0; i < 3; i++) { let t = 0; for (let k = 0; k < 3; k++) { const v = W.elements[4 * k + i]; M[o + 4 * i + k] = v; t += M[f + 4 * i + k] * p[k] - v * p[k] } M[o + 4 * i + 3] = t + M[f + 4 * i + 3] } } }
const A = new T.Quaternion(), W = new T.Matrix4(), rows = (M, o) => W.set(M[o], M[o + 1], M[o + 2], 0, M[o + 4], M[o + 5], M[o + 6], 0, M[o + 8], M[o + 9], M[o + 10], 0, 0, 0, 0, 1)
