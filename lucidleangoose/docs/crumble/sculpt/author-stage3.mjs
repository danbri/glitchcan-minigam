// Stage 3 of the Crumble sculpt, on stage 2 (author-stage2.mjs):
// 1 the toasted crust as ONE offset shell (bake.mjs op 'shell'): 0.5 m thick
//   (0.2 m above the old surface; the body under it eroded 0.3 m),
//   over the hump, shoulder tops, crown and brow, the forearm and mitten tops
//   (where the sheet puts it), with a draped edge, Voronoi plates 1-3 m
//   across, cracks about 0.2 m wide (dark, the pale body in a quarter), one flat colour per
//   plate (charred toward the hump), and a toasted golden band below the edge;
// 2 the furnace: a vertical almond cavity about 6 m tall (top at 17.3 m, so
//   1.5 m of pale chest separates it from the chin) and 2 m wide, cut
//   1.6 m deep into the chest, a molten back wall and a hot core that glow,
//   a thick dark crust lip (a second shell) broken by cracks;
// 3 the face: a pale head block with its own outline under a crust band at
//   the crown and brow; deep dark eye cups with embers that read at distance;
//   a dark mouth slit with a dim ember. No surface detail (puffs, drips) yet: that is stage 4.
//   node author-stage3.mjs <strokes.json>
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { BOUNDS } from './author-blockout.mjs'
import { stage2 } from './author-stage2.mjs'
import { kit, P } from './sculptkit.mjs'
const E = (c, r) => ({ t: 'ellipsoid', c, r })
export const CRUST = { mask: null, except: null }
export function stage3(K = kit(20261217)) {
  const { S, ell, sph, add, cut, paint } = K
  stage2(K)
  const sym = (f) => { for (const s of [1, -1]) f(s) }
  // ---- 1 The crust shell. Mask: a cap over the top of the torso whose lower
  // edge sits at about 19.5 m at the front and drops in a few tongues at the
  // shoulders and back; the crown and brow; the forearm and mitten tops.
  const mask = [E([0, 23.2, -1.2], [10.5, 5.1, 8.2])]
  for (const [x, y, z] of [[5.2, 19.2, 1.5], [-5.4, 19.0, 1.2], [6.6, 18.7, -1.2], [-6.4, 18.9, -1.6], [3.0, 18.9, -4.2], [-2.6, 19.2, -4.4], [0.2, 18.6, -4.8]])
    mask.push(E([x, y, z], [1.3, 1.1, 1.3])) // tongues of the draped edge
  sym((s) => { mask.push(E([s * 8.85, 9.55, 1.3], [2.1, 0.62, 2.3])); mask.push(E([s * 10.15, 12.0, 0.6], [0.45, 2.2, 1.0])) }) // the cuff band over the mitten top, a narrow streak on the outer forearm
  mask.push(E([0, 21.6, 3.4], [2.7, 1.25, 3.0])) // the band over the crown and brow ledge
  const except = [E([0, 18.9, 3.7], [2.9, 2.05, 3.1])] // the head block below the brow ledge stays pale, with its own outline
  sym((s) => except.push({ t: 'capsule', a: [s * 1.5, 21.6, 2.7], b: [s * 2.6, 25.5, 2.6], ra: 1.1, rb: 0.6 })) // not the horns
  CRUST.mask = mask; CRUST.except = except
  add({ op: 'shell', mask, except, t: 0.5, inset: 0.45, ramp: 0.5, cell: 2.8, crack: 0.17, dig: 0.15, halo: 1.3, col: P.crust, col2: P.charred, crackCol: P.dark, crackPale: 0.6, golden: P.golden, dark: [20.0, 23.0] })
  // ---- 2 The furnace: the lip first (a second, darker shell round the slit),
  // then the cavity cut through it, then the molten wall and the core.
  const fy = (t) => 11.3 + 6.0 * t, fw = (t) => 1.05 * Math.sin(Math.PI * t) ** 0.8 + 0.08
  add({ op: 'shell', mask: [E([0, 14.3, 4.3], [1.95, 3.8, 1.6])], except: [], t: 0.45, inset: 0.1, ramp: 0.5, cell: 2.6, crack: 0.12, dig: 0.05, halo: 0.6, col: P.dark, col2: P.charred, crackCol: P.caramel, golden: P.caramel, dark: [12, 18] })
  for (let t = 0.02; t <= 0.98; t += 0.04) cut({ t: 'ellipsoid', c: [0, fy(t), 5.0], r: [fw(t), 0.55, 1.9], k: 0.15, col: P.molten, glow: 0.55 })
  ell([0, 14.3, 3.35], [0.95, 2.7, 0.5], P.molten, 0.35, { glow: 0.85 }) // the molten back wall
  ell([0, 14.1, 3.55], [0.35, 1.8, 0.35], P.core, 0.3, { glow: 1.0 }) // the hot core
  for (let t = 0.1; t <= 0.9; t += 0.2) sym((s) => paint({ t: 'sphere', c: [s * (fw(t) + 0.05), fy(t), 4.55], r: 0.35, k: 0.3, col: P.amber, glow: 0.35 })) // glow on the rim only
  // ---- 3 The face: ember eyes deep in the cups, a dim ember in the mouth.
  sym((s) => cut({ t: 'ellipsoid', c: [s * 0.85, 19.75, 5.0], r: [0.5, 0.36, 0.6], k: 0.15, col: P.socket })) // deep, dark eye cups (no pale rims)
  sym((s) => { ell([s * 0.85, 19.72, 4.62], [0.38, 0.24, 0.25], P.molten, 0.05, { glow: 0.95 }); ell([s * 0.85, 19.72, 4.75], [0.2, 0.12, 0.12], P.core, 0.04, { glow: 1 }) }) // embers that read at distance
  cut({ t: 'ellipsoid', c: [0, 18.6, 5.15], r: [1.35, 0.14, 0.45], k: 0.08, col: P.socket }) // the mouth slit, dark
  ell([0, 18.6, 4.75], [1.1, 0.08, 0.15], P.ember, 0.04, { glow: 0.35 })
  return S
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const S = stage3()
  writeFileSync(process.argv[2] ?? 'strokes.json', JSON.stringify({ bounds: BOUNDS, strokes: S }))
  console.log(S.length, 'strokes')
}
