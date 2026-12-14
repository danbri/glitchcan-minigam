// Stage 2, round 2 (kept for the record; DO NOT COMMIT in review stage2b, see docs/crumble-blockout-20261214.md).
// Stage 2 of the Crumble sculpt (round 2): secondary forms on the stage-1
// block-out (author-blockout.mjs), built from material and gravity, not
// anatomy (moderator, review stage2): sleeve arms that sag, one flat chest
// plane and one belly overhang with a drooping edge, a few large slump rolls
// on the back, a stepped hump crest with a ledge over the sunk head, a heavy
// undershot jaw, plain mitten fists with one thumb lobe, flat slab feet.
// No deltoid, bicep, pec, ab, spine, cuff rings or toes. Still pale (crust,
// furnace and face colour are stage 3; fine puffs are stage 4). Checked with
// sil.mjs against the sheet like stage 1.
//   node author-stage2.mjs <strokes.json>
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { blockout, BOUNDS } from './author-blockout.mjs'
import { kit, P } from './sculptkit.mjs'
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
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.05, droop = 0.35 * Math.cos(i * 0.9) // the edge hangs lower in places
    ell([x, 9.3 - droop - 0.03 * x * x, 1.9 - 0.04 * x * x], [1.25, 0.95, 1.5], V, 0.9)
  }
  // Flanks slumping outward low, the pear narrowing to the hips.
  sym((s) => { for (const [y, z, r] of [[13.6, -0.6, [1.5, 2.4, 3.2]], [11.0, -0.8, [1.4, 1.9, 3.0]], [9.3, -1.6, [1.3, 1.3, 2.4]]]) ell([s * (y > 12 ? 4.9 : 4.2), y, z], r, V, 1.4) })
  // The back: a roll under the hump and two broad sag folds, quiet between.
  for (const [y, z, rz, w, n] of [[18.4, -3.9, 1.5, 4.8, 7], [13.0, -3.9, 1.4, 4.6, 7], [9.9, -3.0, 1.3, 4.0, 5]]) {
    for (let i = 0; i < n; i++) {
      const x = -w + (2 * w * i) / (n - 1) + 0.3 * Math.sin(i * 2.3 + y)
      const dy = 0.45 * Math.sin(i * 1.7 + y) // uneven, so the rolls do not read as bands
      ell([x, y + dy - 0.05 * x * x, z + 0.25 + 0.03 * x * x], [1.7, 1.5, rz], V, 2.0)
    }
  }
  // ---- The hump: a crest 1-1.5 m above and behind the crown, and a ledge
  // lip at its front edge, so the head sits tucked under it.
  for (let i = -4; i <= 4; i++) { const x = i * 1.0; ell([x, 21.55 - 0.06 * x * x, -1.5 + 0.03 * x * x], [1.4, 1.05, 2.0], V, 1.0) }
  for (let i = -3; i <= 3; i++) { const x = i * 0.95; ell([x, 21.7 - 0.05 * x * x, 0.35], [1.05, 0.5, 1.0], V, 0.6) }
  // ---- The head: a square block sunk forward and low, grown into the
  // shoulders; a brow ledge that shades the eyes; a heavy, square, undershot
  // jaw wider than the brow; a wide, low mouth slit. No nose.
  ell([0, 20.2, 2.65], [2.0, 1.5, 2.1], V, 0.8) // cranium
  ell([0, 19.5, 0.95], [2.5, 1.9, 1.7], V, 1.6) // back of the skull into the shoulder mass
  ell([0, 20.7, 4.35], [2.3, 0.55, 1.3], V, 0.35) // brow ledge
  ell([0, 18.5, 3.25], [2.6, 1.0, 2.0], V, 0.6) // jaw block
  sym((s) => ell([s * 2.15, 18.35, 3.15], [0.8, 1.0, 1.6], V, 0.35)) // square jaw corners
  ell([0, 18.0, 4.30], [2.0, 0.5, 0.95], V, 0.4) // undershot lower jaw, ahead of the upper lip
  ell([0, 19.0, 4.30], [1.6, 0.45, 0.75], V, 0.35) // upper lip mass
  sym((s) => ell([s * 1.35, 19.4, 4.25], [0.85, 0.65, 0.8], V, 0.5)) // cheeks
  sym((s) => cut({ t: 'ellipsoid', c: [s * 0.85, 20.1, 4.95], r: [0.45, 0.32, 0.5], k: 0.2, col: P.shade })) // sockets under the brow
  cut({ t: 'ellipsoid', c: [0, 18.55, 5.00], r: [1.5, 0.13, 0.55], k: 0.1, col: P.shade }) // mouth slit
  // Horns: thick at the root on the crown corners, out, up, tips hooked in.
  sym((s) => {
    const pts = [[1.45, 21.1, 2.6], [2.55, 22.3, 2.45], [3.0, 23.8, 2.4], [2.45, 25.35, 2.75]], r = [0.85, 0.6, 0.38, 0.1]
    for (let i = 0; i < 3; i++) cap(pts[i].map((x, j) => (j ? x : s * x)), pts[i + 1].map((x, j) => (j ? x : s * x)), r[i], r[i + 1], P.horn, i ? 0.12 : 0.4)
  })
  // ---- Arms: heavy stuffed sleeves, one continuous chain from the shoulder
  // mass to the mitten, sagging a little at the elbow; no separate caps.
  sym((s) => {
    const path = [[6.4, 18.6, -0.7], [7.6, 17.6, -0.4], [8.3, 15.8, 0.0], [8.65, 14.0, 0.4], [8.8, 12.5, 0.75], [8.8, 11.0, 1.0], [8.8, 9.6, 1.25]]
    const rad = [1.6, 1.6, 1.5, 1.45, 1.42, 1.42, 1.5]
    for (let i = 0; i + 1 < path.length; i++) cap(path[i].map((x, j) => (j ? x : s * x)), path[i + 1].map((x, j) => (j ? x : s * x)), rad[i], rad[i + 1], V, i ? 0.6 : 1.4)
    ell([s * 8.5, 13.7, -0.2], [1.2, 1.4, 1.1], V, 1.0) // the sleeve sags behind the elbow
    // Mitten: one rounded block, a squarer knuckle edge, one thumb lobe.
    ell([s * 8.85, 5.4, 1.9], [1.65, 0.95, 1.4], V, 0.8)
    ell([s * 7.45, 7.7, 2.1], [0.65, 1.1, 0.7], V, 0.45)
  })
  // ---- Legs: the hips overhang the pillars; flat slab feet.
  sym((s) => {
    ell([s * 3.7, 7.7, 0.1], [2.2, 1.4, 2.45], V, 1.2)
    ell([s * 4.25, 0.9, 0.4], [2.45, 0.95, 3.45], V, 0.6)
    ell([s * 4.25, 0.75, 2.75], [2.3, 0.75, 1.0], V, 0.7) // rounded front edge
  })
  cut({ t: 'ellipsoid', c: [0, -60, 0], r: [80, 60, 80], k: 0.3 }) // flat soles on the ground
  return S
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const S = stage2()
  writeFileSync(process.argv[2] ?? 'strokes.json', JSON.stringify({ bounds: BOUNDS, strokes: S }))
  console.log(S.length, 'strokes')
}
