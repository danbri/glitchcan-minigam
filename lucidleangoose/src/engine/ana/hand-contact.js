// Body 2 has two rigid finger links and a thumb. The visible hand has fifteen
// phalanges. Transfer the solved motion first, then resolve passive contact
// of those extra phalanges. Never write back to the body or the object.
import { Matrix4, Vector3 } from 'three'
import { FRAMES } from '../../../docs/studies/hands/hand-skin.js?v=7'
import { digits, wrists } from '../../../docs/studies/rummage/figure.js'

/** Unilateral sphere vs capsule constraints. The gradient of distance for a
 * small turn about a knuckle is lever cross normal. Limit lateral compliance
 * for the fingers. Nothing attracts a digit to the surface across a gap. */
export function handContact(links, rest, centre, radius) {
  const hands = digits(links, rest), bones = hands[0], scale = wrists(rest, false)[0].k
  const ball = new Vector3(...centre), origin = new Vector3(), normal = new Vector3()
  const point = new Vector3(), along = new Vector3(), gradient = new Vector3()
  const axis = new Vector3(), turn = new Matrix4(), shift = new Matrix4()
  for (let first = 1; first <= 13; first += 3) {
    origin.setFromMatrixPosition(bones[first])
    if (origin.distanceTo(ball) > radius + .14 * scale) continue
    axis.setFromMatrixColumn(bones[first], 0)
    // Bound deviation from the solved link to 15 degrees even on deep contact.
    let budget = Math.PI / 12
    for (let pass = 0; pass < 5 && budget > 0; pass++) {
      let depth = 0
      for (let i = first; i < first + 3; i++) {
        const frame = FRAMES[i - 1]
        point.setFromMatrixPosition(bones[i])
        along.setFromMatrixColumn(bones[i], 1)
        const t = normal.subVectors(point, ball).dot(along)
        point.addScaledVector(along, -Math.min(frame.long * scale, Math.max(0, t)))
        const gap = normal.subVectors(point, ball).length() - radius - frame.thick * scale
        if (-gap <= depth) continue
        depth = -gap
        gradient.crossVectors(point.sub(origin), normal.normalize())
      }
      if (depth < .0001) break
      // A thumb can oppose the other digits. The other knuckles mostly flex.
      const axial = gradient.dot(axis), lateral = first === 13 ? 1 : .25
      const compliance = lateral * gradient.lengthSq() + (1 - lateral) * axial * axial
      gradient.multiplyScalar(lateral).addScaledVector(axis, (1 - lateral) * axial)
      const arm = gradient.length()
      if (arm < 1e-6) break
      const angle = Math.min(budget, .16, depth * arm / (compliance + (.008 * scale) ** 2))
      turn.makeTranslation(origin).multiply(shift.makeRotationAxis(gradient.normalize(), angle))
        .multiply(shift.makeTranslation(-origin.x, -origin.y, -origin.z))
      for (let i = first; i < first + 3; i++) bones[i].premultiply(turn)
      budget -= angle
    }
  }
  return hands
}
