// Stage 2, round 3 (kept for the record; DO NOT COMMIT in review stage2c, see docs/crumble-blockout-20261214.md).
// Stage 2 of the Crumble sculpt (round 3): secondary forms on the stage-1
// block-out (author-blockout.mjs), built from material and gravity, not
// anatomy (moderator, review stage2): sleeve arms that sag, one flat chest
// plane and one belly overhang with a drooping edge, a few large slump rolls
// on the back, a stepped hump crest with a ledge over the sunk head, a heavy
// undershot jaw, plain mitten fists with one thumb lobe, flat slab feet.
// No deltoid, bicep, pec, ab, spine, cuff rings or toes. Still pale (crust,
// furnace and face colour are stage 3; fine puffs are stage 4). Checked with
// sil.mjs against the sheet like stage 1. Round 3 (review stage2b): the head
// is its own square block, forward and low under a stepped hump crest, with a
// brow shelf, a heavy square jaw and a flat jaw underside; the arm chain became
// two long segments with uneven sag rolls; fewer, broader back rolls.
//   node author-stage2.mjs <strokes.json>
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { blockout, BOUNDS } from './author-blockout.mjs'
import { kit, P, field, addv, nrm, frame } from './sculptkit.mjs'
export function stage2(K = kit(20261216)) {
  const { S, ell, cap, cut } = K
  const V = P.vanilla
  const sym = (f) => { for (const s of [1, -1]) f(s) }
  // Stage 1 without its horns (rebuilt below).
  // The hump stroke is made smaller and moved forward: the crest below
  // carries the hump now, and stage 1's put the upper back 0.5 m behind the sheet.
  for (const s of blockout()) {
    if (s.t === 'capsule' && s.col[0] < 0.2) continue
    if (s.t === 'ellipsoid' && s.c[1] === 20.9 && s.c[2] === -1.8) { s.c = [0, 20.7, -1.4]; s.r = [4.4, 2.1, 2.6] }
    S.push(s)
  }
  // ---- Torso. One flat, vertical, slightly sagging chest plane; one belly
  // overhang whose lower edge droops in a chain of soft lobes over the seat.
  ell([0, 16.2, 2.0], [5.6, 4.0, 1.7], V, 2.5)
  ell([0, 11.0, 1.7], [5.4, 2.7, 2.0], V, 2.2)
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.7, droop = 0.35 * Math.cos(i * 0.6) // the edge hangs lower in places
    ell([x, 9.3 - droop - 0.03 * x * x, 1.9 - 0.04 * x * x], [1.25, 0.95, 1.5], V, 0.9)
  }
  // Flanks slumping outward low, the pear narrowing to the hips.
  sym((s) => { for (const [y, z, r] of [[13.6, -0.6, [1.5, 2.4, 3.2]], [11.0, -0.8, [1.4, 1.9, 3.0]], [9.3, -1.6, [1.3, 1.3, 2.4]]]) ell([s * (y > 12 ? 4.9 : 4.2), y, z], r, V, 1.4) })
  // The back: a few broad, uneven slump rolls sloping down to the sides; the
  // lowest overhangs the tops of the legs.
  for (const [x, y, z, r] of [[-2.6, 18.0, -3.4, [2.6, 1.5, 1.5]], [2.4, 18.4, -3.4, [2.4, 1.4, 1.5]], [0, 14.6, -3.8, [3.2, 1.6, 1.3]],
    [-3.4, 12.6, -3.2, [2.2, 1.5, 1.5]], [3.2, 12.2, -3.2, [2.4, 1.5, 1.5]], [-2.4, 9.6, -2.3, [2.6, 1.3, 1.6]], [2.6, 9.4, -2.3, [2.5, 1.3, 1.6]]]) ell([x, y, z], r, V, 2.0)
  // ---- The hump: a crest about 1 m above the crown, behind the head, with
  // a steep front ledge the head tucks under.
  for (let i = -6; i <= 6; i++) { const x = i * 0.7; ell([x, 21.6 - 0.06 * x * x, -1.6 + 0.03 * x * x], [1.4, 1.05, 2.0], V, 1.0) }
  for (let i = -5; i <= 5; i++) { const x = i * 0.6; ell([x, 21.85 - 0.06 * x * x, 0.45], [1.05, 0.6, 0.75], V, 0.5) }
  // (A shoulder ledge of lobes at 19 m was tried in this round and read as an
  // icing ring, which an earlier ruling rejected; the crust shell's edge in
  // stage 3 makes that shelf instead.)
  // ---- The head: its own square block, forward and low, a small blend to
  // the body (a crease and a shadow under the jaw); a brow shelf over the
  // sockets; an upper face; a heavy, square, undershot jaw (wider than the
  // brow); the mouth slit between them. No nose. (A cut and a plate for a
  // flat jaw underside both read as a second mouth or a bone; dropped.)
  ell([0, 20.3, 3.2], [2.05, 1.45, 2.2], V, 0.5) // cranium
  ell([0, 19.7, 4.2], [2.0, 0.95, 1.15], V, 0.3) // upper face
  ell([0, 20.85, 4.8], [2.0, 0.5, 1.05], V, 0.45) // brow shelf, about 0.6 m over the sockets
  sym((s) => ell([s * 1.55, 20.6, 4.6], [0.9, 0.48, 0.95], V, 0.4)) // the brow drops at the temples (not a visor)
  ell([0, 18.3, 3.45], [2.45, 0.75, 1.95], V, 0.3) // jaw block, level with the upper face (the sheet's brow is the most forward point)
  sym((s) => ell([s * 1.95, 18.45, 4.1], [0.7, 0.55, 1.1], V, 0.25)) // square jaw corners
  sym((s) => cut({ t: 'ellipsoid', c: [s * 0.85, 20.2, 5.3], r: [0.45, 0.33, 0.45], k: 0.15, col: P.shade })) // sockets
  cut({ t: 'ellipsoid', c: [0, 18.95, 5.35], r: [1.6, 0.14, 0.45], k: 0.08, col: P.shade }) // mouth slit between the face and the jaw
  // Horns: thick at the root on the crown corners, out, up, tips hooked in.
  sym((s) => {
    const pts = [[1.45, 21.1, 2.6], [2.55, 22.3, 2.45], [3.0, 23.8, 2.4], [2.45, 25.35, 2.75]], r = [0.85, 0.6, 0.38, 0.1]
    for (let i = 0; i < 3; i++) cap(pts[i].map((x, j) => (j ? x : s * x)), pts[i + 1].map((x, j) => (j ? x : s * x)), r[i], r[i + 1], P.horn, i ? 0.12 : 0.4)
  })
  // ---- Arms: heavy stuffed sleeves, two long segments with one smooth outer
  // surface; uneven sag rolls on the underside (upper arm, elbow, wrist).
  sym((s) => {
    const X = (p) => p.map((x, j) => (j ? x : s * x))
    cap(X([6.5, 18.6, -0.7]), X([8.55, 13.9, 0.35]), 1.6, 1.45, V, 1.4)
    cap(X([8.55, 13.9, 0.35]), X([8.8, 9.6, 1.25]), 1.45, 1.5, V, 0.5)
    ell(X([8.0, 15.8, -0.9]), [1.15, 1.6, 1.0], V, 1.2) // upper-arm sag, inner back
    ell(X([8.4, 13.4, -0.5]), [1.05, 0.8, 1.0], V, 0.9) // gathered at the elbow
    ell(X([8.6, 10.1, 0.5]), [1.4, 0.75, 1.3], V, 0.8) // wrist roll, heavier underneath
    // Mitten: one rounded block, a squarer knuckle edge, one thumb lobe.
    ell(X([8.85, 5.4, 1.9]), [1.65, 0.95, 1.4], V, 0.8)
    ell(X([7.45, 7.7, 2.1]), [0.65, 1.1, 0.7], V, 0.45)
  })
  // ---- Legs: the hips overhang the pillars; flat slab feet.
  sym((s) => {
    ell([s * 3.7, 7.7, 0.1], [2.2, 1.4, 2.45], V, 1.2)
    ell([s * 4.25, 0.75, 0.4], [2.45, 0.8, 3.45], V, 0.6)
    ell([s * 4.25, 0.6, 2.75], [2.35, 0.62, 1.0], V, 0.5) // squarer front edge
  })
  cut({ t: 'ellipsoid', c: [0, -60, 0], r: [80, 60, 80], k: 0.3 }) // flat soles on the ground
  return S
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const S = stage2()
  writeFileSync(process.argv[2] ?? 'strokes.json', JSON.stringify({ bounds: BOUNDS, strokes: S }))
  console.log(S.length, 'strokes')
}
