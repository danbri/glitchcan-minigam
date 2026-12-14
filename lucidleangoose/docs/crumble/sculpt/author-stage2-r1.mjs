// Stage 2, round 1 (kept for the record; DO NOT COMMIT in review stage2, see docs/crumble-blockout-20261214.md).
// Stage 2 of the Crumble sculpt: secondary forms on the stage-1 block-out
// (author-blockout.mjs). 100-300 strokes: the slumped marshmallow masses of
// the chest, belly, flanks, back and hump; a square head block with a brow
// ledge and a heavy jaw; shoulders, arm masses, mitten fists with a thumb and
// knuckles; thigh and ankle sags, toes and heels; burnt-sugar horns. Still
// pale (colour, crust, furnace and face detail are stage 3). Checked with
// sil.mjs against the sheet like stage 1.
//   node author-stage2.mjs <strokes.json>
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { blockout, BOUNDS } from './author-blockout.mjs'
import { kit, P, field, onSurface, nrm, addv, frame } from './sculptkit.mjs'
export function stage2(K = kit(20261215)) {
  const { S, rnd, ell, sph, cap, cut, jit } = K
  // Stage 1, but with the horns and the head core left for the new head below.
  for (const s of blockout()) if (!(s.t === 'capsule' && s.col[0] < 0.2)) S.push(s)
  const V = P.vanilla
  // ---- Torso masses: slumped lobes that keep the pear (no anatomy).
  ell([0, 16.6, 2.3], [5.2, 3.6, 2.0], V, 2.0) // the chest drum under the collar
  ell([0, 11.4, 2.1], [5.2, 3.1, 1.9], V, 1.6) // the belly sag
  ell([0, 9.9, 1.4], [4.4, 1.6, 2.1], V, 1.4) // belly underside, overhanging the seat
  for (const s of [1, -1]) {
    ell([s * 5.0, 12.6, -0.5], [1.6, 3.4, 3.6], V, 1.5) // flanks
    ell([s * 3.4, 16.2, -3.2], [3.0, 4.2, 1.9], V, 1.6) // the two back masses under the hump
    ell([s * 2.8, 10.8, -2.7], [2.6, 2.4, 1.6], V, 1.4) // lower back sags
    ell([s * 6.3, 18.8, -0.6], [2.2, 2.1, 3.0], V, 1.2) // shoulder caps (the widest form)
    ell([s * 3.6, 13.8, 3.2], [2.2, 1.6, 1.3], V, 1.0) // side lobes of the belly
  }
  // The hump: three lobes, highest behind the head.
  ell([0, 20.9, -1.2], [3.6, 1.7, 2.2], V, 1.2)
  for (const s of [1, -1]) ell([s * 2.6, 20.8, -1.4], [2.3, 1.6, 2.1], V, 1.2)
  // ---- The head: a square block sunk forward and low, the back of the skull
  // grown into the shoulders; a brow ledge, cheeks and a heavy, low jaw.
  ell([0, 20.2, 2.9], [2.0, 1.5, 2.15], V, 0.8) // cranium
  ell([0, 19.5, 1.2], [2.5, 1.9, 1.7], V, 1.6) // back of the skull into the shoulder mass
  ell([0, 18.35, 3.35], [2.35, 0.95, 2.0], V, 0.6) // the heavy jaw block, wider than the skull
  ell([0, 18.05, 4.3], [1.5, 0.55, 0.9], V, 0.45) // chin
  ell([0, 20.75, 4.5], [2.3, 0.62, 1.25], V, 0.35) // brow ledge, overhanging the eyes
  ell([0, 19.75, 5.15], [0.55, 0.6, 0.55], V, 0.3) // a short, broad nose mound
  ell([0, 18.95, 4.75], [1.5, 0.45, 0.75], V, 0.35) // upper lip mass
  for (const s of [1, -1]) {
    ell([s * 1.35, 19.2, 4.5], [0.85, 0.7, 0.85], V, 0.5) // cheeks
    ell([s * 2.0, 18.7, 2.6], [0.8, 0.9, 1.2], V, 0.8) // jaw corners
  }
  // Eye sockets set back under the brow ledge (in its shadow), a straight,
  // low mouth line between the lip mass and the jaw.
  for (const s of [1, -1]) cut({ t: 'ellipsoid', c: [s * 0.85, 20.05, 5.25], r: [0.48, 0.36, 0.45], k: 0.2, col: P.shade })
  cut({ t: 'ellipsoid', c: [0, 18.62, 5.3], r: [1.45, 0.12, 0.5], k: 0.1, col: P.shade })
  // Horns: three tapering segments, out, up and a little back.
  for (const s of [1, -1]) {
    const pts = [[1.45, 21.1, 2.7], [2.5, 22.3, 2.5], [2.95, 23.8, 2.4], [2.75, 25.35, 2.8]]
    const r = [0.7, 0.55, 0.35, 0.1]
    for (let i = 0; i < 3; i++) cap(pts[i].map((x, j) => (j ? x : s * x)), pts[i + 1].map((x, j) => (j ? x : s * x)), r[i], r[i + 1], P.horn, i ? 0.1 : 0.35)
  }
  // ---- Arms: shoulder puff, upper-arm sag, elbow, forearm, wrist ridge.
  for (const s of [1, -1]) {
    ell([s * 8.0, 17.4, -0.2], [1.6, 2.0, 1.9], V, 1.0)
    ell([s * 8.75, 15.0, 0.55], [1.8, 1.9, 1.9], V, 0.9)
    ell([s * 9.1, 11.6, 1.0], [1.5, 1.9, 1.7], V, 0.8)
    ell([s * 8.85, 9.8, 1.2], [1.85, 0.6, 1.95], V, 0.4) // wrist ridge (the crust band in stage 3)
    cut({ t: 'capsule', a: [s * 10.4, 13.6, 0.4], b: [s * 9.4, 13.4, 2.4], ra: 0.14, rb: 0.1, k: 0.2, col: P.shade }) // elbow crease
    // The mitten: palm mass, curled finger mass, knuckle ridge, thumb.
    ell([s * 8.85, 6.2, 1.85], [1.6, 1.6, 1.25], V, 0.6)
    for (let i = 0; i < 4; i++) sph([s * (8.1 + 0.55 * i), 5.2 + 0.12 * Math.sin(i * 1.3), 2.0], 0.55, V, 0.35)
    ell([s * 7.5, 7.6, 2.2], [0.7, 1.15, 0.75], V, 0.45, { frame: [nrm([1, 0.3 * s, 0]), nrm([-0.3 * s, 1, 0.2]), [0, -0.2, 1]] })
    cut({ t: 'capsule', a: [s * 7.9, 6.7, 3.25], b: [s * 9.9, 6.6, 3.1], ra: 0.1, rb: 0.08, k: 0.15, col: P.shade }) // finger line
  }
  // ---- Legs: thigh sag under the body, knee, ankle sag, toes, heel.
  for (const s of [1, -1]) {
    ell([s * 3.7, 7.6, 0.2], [2.25, 1.6, 2.55], V, 1.0)
    ell([s * 3.75, 5.1, 0.9], [1.4, 1.2, 1.1], V, 0.8)
    ell([s * 3.85, 2.6, 0.2], [2.15, 0.85, 2.45], V, 0.7)
    for (const dx of [-1.35, 0, 1.35]) sph([s * (4.25 + dx), 0.75, 3.0 - 0.25 * Math.abs(dx)], 0.85, V, 0.4)
    ell([s * 4.15, 0.95, -2.3], [1.7, 0.95, 1.2], V, 0.5)
  }
  cut({ t: 'ellipsoid', c: [0, -60, 0], r: [80, 60, 80], k: 0.3 }) // flat soles on the ground
  // ---- Marshmallow pillows (0.8-2.2 m): flattened lobes lying on the
  // surface, slumped downward, to break the perfect ellipsoids; none on the
  // face, the hump top or the horns. (Fine puffs are stage 4.)
  const F = field(S)
  const chest = (p) => Math.abs(p[0]) < 5 && p[2] > 1 && p[1] > 12 && p[1] < 18.5 // stretched smooth
  const face = (p) => chest(p) || (p[2] > 2.2 && p[1] > 17.4 && Math.abs(p[0]) < 2.6) || p[1] > 21.8 || p[1] < 3 || (Math.abs(p[0]) > 6.8 && p[1] < 10.2)
  const box = [[-11.5, 0.5, -7], [11.5, 23, 7]]
  for (const [n, r0, r1, k] of [[55, 1.4, 2.2, 0.7], [45, 0.8, 1.2, 0.45]]) {
    for (const [p, g] of onSurface(F, rnd, n, box, (p) => !face(p) && p[1] > 0.6, r0 * 1.3)) {
      const r = r0 + (r1 - r0) * rnd()
      const c = addv(p, g, -0.5 * r).map((x, i) => (i === 1 ? x - 0.2 * r : x))
      ell(c, [r * 1.15, r * 0.45, r], jit(V, 0.01), k, { frame: frame(g, rnd() * Math.PI) })
    }
  }
  return S
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const S = stage2()
  writeFileSync(process.argv[2] ?? 'strokes.json', JSON.stringify({ bounds: BOUNDS, strokes: S }))
  console.log(S.length, 'strokes')
}
