// The breath in the clothes: for each point of the clothes mesh its way at the amount 1, by the rule of her skin (breathWay in suit-body.js), so that cloth and skin go together. The vertex shader adds way * amount to the
// rest place (skin.js). The normals stay. Limbs, hands, the skin of this mesh, shoes and watch do not move. The fourth byte is the share of the swing (hem-swing.js). Both are in the data file (clothes-mesh.js). Record: docs/people-body/garments.md, "Breath".
import { breathWay } from './suit-body.js'
import { BELT } from './belt-bone.js'
import { REACH } from './breath-reach.js'

const TRUNK = new Set([0, 1, 16, BELT]) // pelvis, chest, head (the fade of breathWay stops the collar) and the belt bone
/** a: userData of figure() after fitClothes(). -> 4 bytes a point, snorm8x4. */
export function clothesBreath({ pos, wt, bone, part, n }) {
  const out = new Int8Array(4 * n); if (!part) return out
  for (let i = 0; i < n; i++) {
    if (part[i] < 2 || part[i] > 4) continue
    let trunk = 0, all = 0; for (let k = 6 * i; k < 6 * i + 6; k++) { all += wt[k]; if (TRUNK.has(bone[k])) trunk += wt[k] }
    if (!trunk) continue
    const way = breathWay([1000 * pos[3 * i], 1000 * pos[3 * i + 1], 1000 * pos[3 * i + 2]], 1 - trunk / all)
    for (let k = 0; k < 3; k++) out[4 * i + k] = Math.max(-127, Math.min(127, Math.round((127 * way[k]) / REACH)))
  }
  return out
}
