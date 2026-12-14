// Stage 1 of the Crumble sculpt: the block-out. 10-20 large strokes only,
// fitted to the reference sheet's outlines (crumble-reference-v1.svg; 9 SVG
// units per metre) and checked with sil.mjs before any detail is added.
// Actor space: metres, +Y up from the ground, +Z forward, +X his left.
//   node author-blockout.mjs <strokes.json>
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const S = []
const V = [0.93, 0.87, 0.76], C = [0.33, 0.1, 0.018], HN = [0.13, 0.05, 0.03]
const ell = (c, r, k, col = V) => S.push({ t: 'ellipsoid', c, r, k, col })
const cap = (a, b, ra, rb, k, col = V) => S.push({ t: 'capsule', a, b, ra, rb, k, col })
export const B = {
  upper: [[0, 17.2, -0.65], [7.7, 5.4, 5.05]], // shoulders and chest: the widest form
  yoke: [[0, 19.4, -1.0], [7.3, 3.0, 4.6]], // squares the shoulder line
  belly: [[0, 12.0, -0.4], [6.7, 4.6, 4.7]], // the pear's lower mass
  seat: [[0, 8.9, -0.2], [5.2, 1.6, 3.6]], // the flat underside between the legs
  hump: [[0, 20.9, -1.8], [4.6, 2.3, 3.0]], // behind and above the head: the highest mass
  head: [[0, 19.7, 3.2], [2.1, 2.2, 2.5]],
}
ell(...B.upper, 0)
ell(...B.yoke, 1.5)
ell(...B.belly, 2.5)
ell(...B.seat, 1.5)
ell(...B.hump, 1.5, C)
ell(...B.head, 1.0)
for (const s of [1, -1]) {
  cap([s * 1.5, 21.0, 2.7], [s * 2.9, 23.2, 2.4], 0.65, 0.45, 0.3, HN) // horn root, out and up
  cap([s * 2.9, 23.2, 2.4], [s * 2.9, 25.3, 2.7], 0.45, 0.12, 0.1, HN) // horn tip
  cap([s * 7.6, 18.4, -0.5], [s * 8.9, 13.5, 0.7], 1.6, 1.55, 1.2) // upper arm from the shoulder
  cap([s * 8.9, 13.5, 0.7], [s * 8.8, 9.8, 1.2], 1.55, 1.6, 0.6) // forearm
  ell([s * 8.85, 6.9, 1.4], [1.8, 2.7, 2.15], 0.6) // fist (mitten) at knee height
  ell([s * 3.7, 4.8, -0.1], [2.0, 4.4, 2.35], 0.8) // pillar leg
  ell([s * 4.25, 1.0, 0.3], [2.4, 1.1, 3.5], 0.6) // broad flat foot
}
export const BOUNDS = [[-13, -0.5, -9], [13, 27, 9]]
export const blockout = () => structuredClone(S)
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(process.argv[2] ?? 'strokes.json', JSON.stringify({ bounds: BOUNDS, strokes: S }))
  console.log(S.length, 'strokes')
}
