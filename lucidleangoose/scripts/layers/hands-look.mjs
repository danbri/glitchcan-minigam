// Clay pictures of both hands of Ana side by side, without a GPU, and the mirror check: node scripts/layers/hands-look.mjs <out.png> [rest|stand|straight|bin<seconds>] [height] [views] [colour]
// straight: the stored form. rest: the relaxed posture. stand: as she stands in the task "push" after 4 s. bin19: the right hand in use, 19 s after the start of the task "bin". In each view the right hand is on the left of the picture; both are turned to their own palm frame, and the left one is not mirrored.
// Views: back, palm, thumb, tips. colour: with the picture of the mesh. Prints the largest distance between the right hand and the mirrored left one, and the angles of all joints. Record: docs/people-body/hands.md.
import { writeFileSync } from 'node:fs'
import { png } from '../sdf-body/foot-look.mjs'
import { dressed, moves, rest, root, who } from '../garments/figure-node.mjs'

const { frames, matrices } = await import(new URL('docs/studies/rummage/figure.js', root)), PARTS = 32, FIRST = 45, unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
await frames()
/** The two hands of the mesh: points (list), triangles, and the bones that move them. */
export async function handsOf(mesh = null) {
  const { userData: a, geometry } = mesh ?? (await dressed()), ix = geometry.index.array, share = [0, 1].map((s) => Float32Array.from({ length: a.n }, (_, i) => { let v = 0; for (let k = 0; k < 6; k++) { const b = a.bone[6 * i + k]; if (b >= FIRST + s * PARTS && b < FIRST + (s + 1) * PARTS) v += a.wt[6 * i + k] } return v }))
  return { a, sides: share.map((w) => { const tri = []; for (let j = 0; j < ix.length; j += 3) if ([0, 1, 2].every((k) => w[ix[j + k]] > 0)) tri.push(ix[j], ix[j + 1], ix[j + 2]); return { tri, points: [...new Set(tri)] } }) }
}
/** Points of the mesh moved by the matrices M, in the frame of the palm bone of each side (right: as it is; left: mirrored in z), mm. */
export function inPalm({ a, sides }, M, at) {
  return sides.map(({ points }, s) => { const out = new Map(), o = 12 * (FIRST + s * PARTS), palm = M.subarray(o, o + 12), root = [0, 1, 2].map((r) => palm[4 * r] * at[s][0] + palm[4 * r + 1] * at[s][1] + palm[4 * r + 2] * at[s][2] + palm[4 * r + 3])
    for (const i of points) { const p = [0, 0, 0]; for (let k = 0; k < 6; k++) { const w = a.wt[6 * i + k]; if (!w) continue; const b = 12 * a.bone[6 * i + k]; for (let r = 0; r < 3; r++) p[r] += w * (M[b + 4 * r] * a.pos[3 * i] + M[b + 4 * r + 1] * a.pos[3 * i + 1] + M[b + 4 * r + 2] * a.pos[3 * i + 2] + M[b + 4 * r + 3]) }
      const d = p.map((v, r) => v - root[r]); out.set(i, [0, 1, 2].map((c) => 1000 * (palm[c] * d[0] + palm[4 + c] * d[1] + palm[8 + c] * d[2]) * (c === 2 && s ? -1 : 1))) } return out })
}
/** Distance of each point of one hand from the surface of the other one, mm, below the wrist. */
export function apart(P, Q, tri, low = -4) {
  const T = []; for (let j = 0; j < tri.length; j += 3) T.push([0, 1, 2].map((k) => Q.get(tri[j + k]))); const sub = (x, y) => [x[0] - y[0], x[1] - y[1], x[2] - y[2]], out = []
  const far = (p, [a, b, c]) => { const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), D = (q) => Math.hypot(...sub(p, q)), L = (x, y, t) => x.map((v, k) => v + t * (y[k] - v)), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return D(a); const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return D(b); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return D(L(a, b, d1 / (d1 - d3))); const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return D(c); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return D(L(a, c, d2 / (d2 - d6))); const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 >= d3 && d5 >= d6) return D(L(b, c, (d4 - d3) / (d4 - d3 + d5 - d6))); const q = 1 / (va + vb + vc); return D(a.map((v, k) => v + ab[k] * vb * q + ac[k] * vc * q)) }
  for (const p of P.values()) { if (p[1] > low) continue; let b = 1e9; for (const t of T) if (Math.abs(t[0][0] - p[0]) < 25 && Math.abs(t[0][1] - p[1]) < 25 && Math.abs(t[0][2] - p[2]) < 25) b = Math.min(b, far(p, t)); out.push(b) }
  return out.sort((x, y) => x - y)
}
/** Way of the view, up in the picture, for a right hand (x: to the thumb, y: to the wrist, z: to the back of the hand). */
const VIEWS = { back: [[0, 0, -1], [0, 1, 0]], palm: [[0, 0, 1], [0, 1, 0]], thumb: [[-1, 0, 0], [0, 1, 0]], tips: [[0, 0.85, -0.5], [0, 0.5, 0.85]] }
/** One hand as a picture. P: points of inPalm(). left: shown as a left hand. */
function draw(P, tri, view, H, left, paint = null) {
  const [d0, u0] = VIEWS[view], d = unit(d0), x = unit(cross(d, u0)), y = cross(x, d), W = Math.round(0.72 * H), s = 235 / H, mid = [5, -85, 0], rgb = new Uint8Array(3 * W * H).fill(236), far = new Float32Array(W * H).fill(1e9), key = new Map(), name = (p) => p.map((v) => Math.round(v * 50)).join(), n = new Map()
  for (const [i, p] of P) key.set(i, name(p)); for (let j = 0; j < tri.length; j += 3) { const [a, b, c] = [0, 1, 2].map((k) => P.get(tri[j + k])), f = cross(b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k])); for (let k = 0; k < 3; k++) { const q = key.get(tri[j + k]), o = n.get(q) ?? [0, 0, 0]; n.set(q, o.map((v, r) => v + f[r])) } }
  let vote = 0; for (const [i, p] of P) if (p[1] < -40) vote += n.get(key.get(i))[2] * (p[2] - 0); const turn = Math.sign(vote) || 1, light = unit([...x.map((v, k) => -0.55 * v + 0.75 * y[k] - 0.75 * d[k])]), fill = unit(x.map((v, k) => 0.8 * v + 0.1 * y[k] - 0.6 * d[k]))
  for (let j = 0; j < tri.length; j += 3) {
    const q = [0, 1, 2].map((k) => { const p = P.get(tri[j + k]).map((v, r) => v - mid[r]); return [W / 2 + (dot(p, x) * (left ? -1 : 1)) / s, H / 2 - dot(p, y) / s, dot(p, d)] }), N = [0, 1, 2].map((k) => n.get(key.get(tri[j + k])).map((v) => v * turn)), area = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]); if (Math.abs(area) < 1e-9) continue
    for (let v = Math.max(0, Math.floor(Math.min(q[0][1], q[1][1], q[2][1]))); v <= Math.min(H - 1, Math.max(q[0][1], q[1][1], q[2][1])); v++) for (let u = Math.max(0, Math.floor(Math.min(q[0][0], q[1][0], q[2][0]))); u <= Math.min(W - 1, Math.max(q[0][0], q[1][0], q[2][0])); u++) {
      const a = u + 0.5 - q[0][0], b = v + 0.5 - q[0][1], w1 = (a * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * b) / area, w2 = ((q[1][0] - q[0][0]) * b - a * (q[1][1] - q[0][1])) / area, w0 = 1 - w1 - w2; if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue; const z = w0 * q[0][2] + w1 * q[1][2] + w2 * q[2][2], o = v * W + u; if (z >= far[o]) continue; far[o] = z
      let m = unit([0, 1, 2].map((k) => w0 * N[0][k] + w1 * N[1][k] + w2 * N[2][k])); if (dot(m, d) > 0) m = m.map((c) => -c); const mirror = left ? m.map((c, k) => c - 2 * dot(m, x) * x[k]) : m, lit = 0.2 + 0.75 * Math.max(0, dot(mirror, light)) + 0.2 * Math.max(0, dot(mirror, fill)); const skin = paint?.(tri[j], tri[j + 1], tri[j + 2], w0, w1, w2) ?? [200, 160, 138]; for (let k = 0; k < 3; k++) rgb[3 * o + k] = Math.min(255, skin[k] * lit * 1.12) }
  }
  return { w: W, h: H, rgb }
}
/** Angles of the joints of a hand from its matrices: for each of the 15 bones the turn against the bone before it, degrees. */
export const turns = (M, s) => Array.from({ length: 15 }, (_, n) => { const i = n + 1, up = i % 3 === 1 ? 0 : i - 1, a = 12 * (FIRST + s * PARTS + i), b = 12 * (FIRST + s * PARTS + up); let t = 0; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) t += M[a + 4 * r + c] * M[b + 4 * r + c]; return (Math.acos(Math.max(-1, Math.min(1, (t - 1) / 2))) * 180) / Math.PI })
/** Turn between the same bone of the right hand and of the mirrored left hand, each against the bone before it, degrees. */
export const uneven = (M) => Array.from({ length: 15 }, (_, n) => { const i = n + 1, up = i % 3 === 1 ? 0 : i - 1, R = [0, 1].map((s) => { const a = 12 * (FIRST + s * PARTS + i), b = 12 * (FIRST + s * PARTS + up), f = [1, 1, s ? -1 : 1]; return [0, 1, 2].map((p) => [0, 1, 2].map((q) => [0, 1, 2].reduce((v, r) => v + M[b + 4 * r + p] * M[a + 4 * r + q], 0) * f[p] * f[q])) }); let t = 0; for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) t += R[0][p][q] * R[1][p][q]; return (Math.acos(Math.max(-1, Math.min(1, (t - 1) / 2))) * 180) / Math.PI })

if (process.argv[1]?.endsWith('hands-look.mjs')) {
  const [out, kind = 'rest', H = '420', views = 'back,palm,thumb,tips', colour] = process.argv.slice(2), J = await rest(), mesh = await dressed(), set = await handsOf(mesh), image = mesh.material.find((m) => m.map).map.image, uv = set.a.uv,
    paint = colour && ((a, b, c, u, v, w) => { const at = [0, 1].map((k) => u * uv[2 * a + k] + v * uv[2 * b + k] + w * uv[2 * c + k]), x = Math.floor((at[0] - Math.floor(at[0])) * image.width), y = Math.floor((at[1] - Math.floor(at[1])) * image.height), o = 4 * (y * image.width + x); return [...image.data.subarray(o, o + 3)].map((q) => q * 1.05) }), still = J.flatMap((r) => [...r, 1, 0, 0, 0, 1, 0, 0, 0, 1])
  let M; if (kind === 'stand') M = matrices((await moves('push', 4, 30)).links.at(-1), J, null, false, 0); else if (/^bin/.test(kind)) M = matrices((await moves('bin', +kind.slice(3), 30)).links.at(-1), J, null, false, 1); else M = matrices(still, J, null, false, 0); M = Float32Array.from(M)
  const { wrists } = await import(new URL('docs/studies/rummage/figure.js', root)), at = wrists(J, false).map((w) => w.at); if (kind === 'straight') for (let b = FIRST; b < FIRST + 2 * PARTS; b++) M.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0], 12 * b)
  const P = inPalm(set, M, at), tell = (n, d) => console.log(n, d.length, 'points, mm: mean', (d.reduce((x, y) => x + y, 0) / d.length).toFixed(2), '95 %', d[Math.floor(0.95 * d.length)].toFixed(2), 'most', d.at(-1).toFixed(2))
  for (const [zone, low, high] of [['hand', -45, -1e9], ['wrist', -4, -45]]) { const cut = (Q) => new Map([...Q].filter(([, p]) => p[1] > high)); tell(zone + ', right to left', apart(cut(P[0]), P[1], set.sides[1].tri, low)); tell(zone + ', left to right', apart(cut(P[1]), P[0], set.sides[0].tri, low)) } const names = ['index', 'middle', 'ring', 'little', 'thumb'], row = (l) => names.map((n, f) => n + ' ' + l.slice(3 * f, 3 * f + 3).map((v) => v.toFixed(1)).join(' / ')).join(' | ')
  console.log('right', row(turns(M, 0))); console.log('left ', row(turns(M, 1))); console.log('apart', row(uneven(M)))
  writeFileSync(out, png(views.split(',').flatMap((v) => [draw(P[0], set.sides[0].tri, v, +H, false, paint), draw(P[1], set.sides[1].tri, v, +H, true, paint)])))
}
