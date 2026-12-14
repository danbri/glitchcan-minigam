// Stage 2 of the Crumble sculpt (round 4): secondary forms on the stage-1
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
// Round 4 (review stage2c): the head is one closed volume at the sheet's size
// (a skull block and a narrower jaw block) with a brow, eye cups and a mouth, under
// one continuous hump with a soft lip and a saddle.
//   node author-stage2.mjs <strokes.json>
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { blockout, BOUNDS } from './author-blockout.mjs'
import { kit, P } from './sculptkit.mjs'
const TILT = -0.25
export function stage2(K = kit(20261216)) {
  const { S, ell, cap, cut, box } = K
  const V = P.vanilla
  const sym = (f) => { for (const s of [1, -1]) f(s) }
  // Stage 1 without its horns (rebuilt below).
  // The hump stroke is made smaller and moved forward: the crest below
  // carries the hump now, and stage 1's put the upper back 0.5 m behind the sheet.
  for (const s of blockout()) {
    if (s.t === 'capsule' && s.col[0] < 0.2) continue
    if (s.t === 'ellipsoid' && s.c[1] === 20.9 && s.c[2] === -1.8) { s.c = [0, 20.7, -1.4]; s.r = [4.4, 2.1, 2.6] }
    if (s.t === 'ellipsoid' && s.c[1] === 19.4 && s.c[2] === -1.0) s.c = [0, 19.4, -0.7] // the upper back 0.3 m in
    if (s.t === 'ellipsoid' && s.c[1] === 17.2 && s.c[2] === -0.65) { s.c = [0, 17.0, -0.9]; s.r = [7.7, 5.25, 5.05] } // its top left the saddle between hump and head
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
  for (const [x, y, z, r] of [[-2.6, 18.0, -3.1, [2.6, 1.5, 1.5]], [2.4, 18.4, -3.1, [2.4, 1.4, 1.5]], [0, 14.6, -3.8, [3.2, 1.6, 1.3]],
    [-3.4, 12.6, -3.2, [2.2, 1.5, 1.5]], [3.2, 12.2, -3.2, [2.4, 1.5, 1.5]], [-2.4, 9.6, -2.3, [2.6, 1.3, 1.6]], [2.6, 9.4, -2.3, [2.5, 1.3, 1.6]]]) ell([x, y, z], r, V, 2.0)
  // ---- The hump: one continuous mass behind the head (overlapping strokes
  // with wide blends, so no lobes show), its crest at the sheet's 22.6 m (about 0.6 m
  // above the crown), a soft lip over the back of the head and a saddle.
  for (let i = -8; i <= 8; i++) { const x = i * 0.5; ell([x, 21.25 - 0.07 * x * x, -1.7 + 0.04 * x * x], [1.6, 1.1, 1.9], V, 1.0) }
  ell([0, 21.4, -0.5], [2.9, 0.45, 0.75], V, 0.5) // the lip over the back of the head (a saddle in front of it)
  // ---- The head: one closed volume at the sheet's size (about 4.2 W x 4.5 H
  // x 5 D m, about 1 m ahead of the chest): a rounded skull block and a
  // narrower rounded jaw block, joined with small blends so the outline shows
  // against the chest; the brow is the most forward point; eye cups under it;
  // a mouth slit. No nose, no recessed face panel (it read as a screen), no
  // cuts beside the head (they holed the chest).
  box([0, 20.25, 2.8], [2.1, 1.55, 2.4], 1.3, V, 0.4, { frame: [[1, 0, 0], [0, Math.cos(TILT), -Math.sin(TILT)], [0, Math.sin(TILT), Math.cos(TILT)]] }) // skull, its top sloping down to the brow as on the sheet
  box([0, 18.8, 2.95], [1.75, 0.8, 2.0], 0.75, V, 0.5) // jaw, narrower than the brow
  ell([0, 20.45, 4.55], [2.05, 0.45, 0.85], V, 0.45) // brow, the most forward point
  sym((s) => cut({ t: 'ellipsoid', c: [s * 0.85, 19.75, 5.15], r: [0.45, 0.32, 0.35], k: 0.2, col: P.shade })) // eye cups
  cut({ t: 'ellipsoid', c: [0, 18.6, 5.2], r: [1.3, 0.11, 0.35], k: 0.08, col: P.shade }) // mouth slit
  // Horns: thick at the root on the crown corners, out, up, tips hooked in.
  sym((s) => {
    const pts = [[1.5, 21.6, 2.7], [2.45, 22.6, 2.5], [2.95, 23.9, 2.4], [2.45, 25.35, 2.75]], r = [0.8, 0.58, 0.36, 0.1]
    ell([s * 1.5, 21.65, 2.7], [0.95, 0.45, 0.95], P.horn, 0.25) // collar at the crown corner
    for (let i = 0; i < 3; i++) cap(pts[i].map((x, j) => (j ? x : s * x)), pts[i + 1].map((x, j) => (j ? x : s * x)), r[i], r[i + 1], P.horn, i ? 0.12 : 0.4)
  })
  // ---- Arms: heavy stuffed sleeves, two long segments with one smooth outer
  // surface; uneven sag rolls on the underside (upper arm, elbow, wrist).
  sym((s) => {
    const X = (p) => p.map((x, j) => (j ? x : s * x))
    cap(X([6.5, 18.6, -0.7]), X([8.55, 13.9, 0.35]), 1.6, 1.45, V, 1.4)
    cap(X([8.55, 13.9, 0.35]), X([8.8, 9.6, 1.25]), 1.45, 1.5, V, 0.5)
    const v = s > 0 ? 1 : 0.85 // the two arms sag differently
    ell(X([8.0, 15.9, -0.9]), [1.15, 1.7 * v, 1.0], V, 1.4) // upper-arm sag, inner back, merged
    ell(X([8.2, 14.9, -0.6]), [1.0, 1.1, 0.9 * v], V, 1.4)
    ell(X([8.45, 13.3 + 0.3 * v, -0.45]), [1.05, 0.75, 1.0], V, 0.9) // one fold at the elbow
    ell(X([8.65, 10.4, 0.55]), [1.35, 0.7 * v + 0.1, 1.3], V, 0.9) // sag above the wrist, heavier underneath
    // Mitten: one rounded block, a squarer knuckle edge, one thumb lobe.
    ell(X([8.85, 5.4, 1.9]), [1.65, 0.95, 1.4], V, 0.8)
    ell(X([7.45, 7.7, 2.1]), [0.65, 1.1, 0.7], V, 0.45)
    ell(X([8.85, 8.85, 1.4]), [1.7, 0.45, 1.9], V, 0.5) // flatter mitten top (for the stage-3 crust plate)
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
