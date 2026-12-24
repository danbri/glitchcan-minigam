// The face of Ana while she picks apples: made by hand, not learned. It gives pulls for the present face muscles, as dance-face.js does; blinks, effort and
// tiredness stay with the reflexes (docs/studies/faces/drive.js). She is attentive and at ease while she looks and reaches, glad when she has the apple, and
// shrugs it off with her mouth when one gets away. Record: docs/people-body/orchard-pick.md, "Her face".
import { SURE } from './dance-face.js'
export const EASE = 0.42 // share of the smile while nothing has happened
/** One corner up and the lips together, brows up in the middle: it got away, no harm done. */
export const SHRUG = { levatorAnguli: [0.1, 0.42], zygomaticusMajor: [0.04, 0.16], orisInner: 0.3, mentalis: 0.18, frontalisInner: 0.2, frontalisOuter: 0.22, levatorPalpebrae: 0.4 }
const near = (v, to, dt, tau) => v + (to - v) * (1 - Math.exp(-dt / tau)), two = (v) => (Array.isArray(v) ? v : [v ?? 0, v ?? 0])
/** rest: the resting face of the person { muscle: pull or [left, right] }. */
export function pickingFace(rest = {}) {
  let glad = EASE, shrug = 0
  return {
    /** has: she holds the apple after a win; away: this one got away. The smile comes in half a second and goes slowly. */
    step(dt, { has, away }) { glad = near(glad, has ? 1 : away ? 0.1 : EASE, dt, has ? 0.35 : 1.4); shrug = near(shrug, away ? 1 : 0, dt, away ? 0.2 : 0.9) },
    get resting() {
      const sum = {}
      for (const id of new Set([...Object.keys(rest), ...Object.keys(SURE), ...Object.keys(SHRUG)])) {
        const a = two(rest[id]), b = two(SURE[id]), c = two(SHRUG[id])
        sum[id] = [0, 1].map((n) => { const calm = a[n] + (b[n] - a[n]) * glad; return calm + (c[n] - calm) * shrug })
      }
      return sum
    },
    get glad() { return glad }, get shrug() { return shrug },
  }
}
