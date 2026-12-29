// The file of her face and jaw muscles (scripts/face-muscles/bake.mjs) and the one rule how a point of it moves, for the shader (face-muscles.js) and the checks (scripts/face-muscles/check.mjs).
// A point has a place at rest p, a share w of the movement of the jaw bone, and a share f of the movement that the skin over it makes beside the jaw bone; grow: how far it moves out with full activation.
export async function readFaceMuscles(bytes) {
  const b = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), v = new DataView(b); if (new TextDecoder().decode(new Uint8Array(b, 0, 4)) !== 'LGFM') throw Error('This is not a file of face muscles.')
  const n = v.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), kinds = { Int16Array, Uint16Array, Uint8Array }, a = {}; for (const [k, [at, count, kind]] of Object.entries(head.arrays)) a[k] = new kinds[kind](b, 8 + n + at, count)
  return { count: head.points, muscles: head.muscles, a }
}
/** Points for the GPU, 16 numbers each: p, f; grow, w; the place of the skin at rest, its share of the jaw; three points of the skin (16 bits), muscle, two shares. face: docs/studies/faces/face.js. */
export function pointsOf({ count, muscles, a }, face) {
  const out = new Float32Array(16 * count), whole = new Uint32Array(out.buffer), { rest, W } = face
  muscles.forEach((m, k) => { const all = 2 * m.nu * m.nv; for (let i = m.first; i < m.first + all; i++) {
    const o = 16 * i, ids = a.i.subarray(3 * i, 3 * i + 3), s = [a.s[2 * i] / 65535, a.s[2 * i + 1] / 65535]; s.push(1 - s[0] - s[1])
    for (let r = 0; r < 3; r++) { out[o + r] = a.p[3 * i + r] * 1e-5 + (r === 1 ? 1.6 : 0); out[o + 4 + r] = a.g[3 * i + r] * 1e-5; out[o + 8 + r] = s[0] * rest[3 * ids[0] + r] + s[1] * rest[3 * ids[1] + r] + s[2] * rest[3 * ids[2] + r] }
    out[o + 3] = a.f[2 * i] / 255; out[o + 7] = a.f[2 * i + 1] / 255; out[o + 11] = s[0] * W[ids[0]] + s[1] * W[ids[1]] + s[2] * W[ids[2]]
    whole[o + 12] = ids[0] | (ids[1] << 16); whole[o + 13] = ids[2] | (k << 16); whole[o + 14] = (a.s[2 * i] | (a.s[2 * i + 1] << 16)) >>> 0
  } }); return out
}
/** Place of point i now, m in the frame of the head: the same rule as placed() of the shader. act: activation of its muscle. */
export function moved(points, i, face, act) {
  const o = 16 * i, w32 = new Uint32Array(points.buffer, 4 * o + 48, 3), ids = [w32[0] & 65535, w32[0] >>> 16, w32[1] & 65535], s = [(w32[2] & 65535) / 65535, (w32[2] >>> 16) / 65535]; s.push(1 - s[0] - s[1]); const { R, t } = face.jaw
  const turn = (p) => [0, 1, 2].map((k) => R[3 * k] * p[0] + R[3 * k + 1] * p[1] + R[3 * k + 2] * p[2] + t[k]), blend = (p, w) => { const q = turn(p); return p.map((v, k) => v + (q[k] - v) * w) }
  const p = blend([points[o], points[o + 1], points[o + 2]], points[o + 7]), r = blend([points[o + 8], points[o + 9], points[o + 10]], points[o + 11]); return p.map((v, k) => v + points[o + 3] * (s[0] * face.pos[3 * ids[0] + k] + s[1] * face.pos[3 * ids[1] + k] + s[2] * face.pos[3 * ids[2] + k] - r[k]) + points[o + 4 + k] * act)
}
/** Triangles: corners of the grids. */
export function trianglesOf(muscles) {
  const T = []; for (const { nu, nv, closed, first } of muscles) for (const side of [0, 1]) for (let j = 0; j < nv - 1; j++) for (let i = 0; i < (closed ? nu : nu - 1); i++) { const o = first + side * nu * nv, A = o + i + nu * j, B = o + ((i + 1) % nu) + nu * j, C = A + nu, D = B + nu; T.push(...(side ? [A, B, C, B, D, C] : [A, C, B, B, C, D])) }
  return Uint32Array.from(T)
}
/** Activation now, 0 to 1, of a muscle (id of docs/studies/faces/muscles.json) on a side: 0 left, 1 right. It is the one of the face physics. While speech holds the jaw at an angle, the physics has no load for the jaw muscles:
 * then it is the load that its own jaw model needs for this angle and speed. jaw: JAW of face.js. */
export function activationOf(face, id, side, jaw) {
  const k = face.at[id]; if (k === undefined) return 0; const act = face.act[2 * k + side], j = face.jaw; if (j.held === null || !['openers', 'masseter', 'temporalis'].includes(id)) return act
  const load = jaw.stiff * j.open + jaw.damp * j.speed, { arm, force } = jaw, most = id === 'openers' ? 2 * arm.openers * force.openers : -2 * (arm.masseter * force.masseter + arm.temporalis * force.temporalis)
  return Math.max(act, Math.min(1, Math.max(0, load / most)))
}
