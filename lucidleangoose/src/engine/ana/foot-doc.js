// The five toes of Ana as nodes of her document (head-doc.js), and an edited node back to the numbers of foot-form.js. No GPU and no DOM.
// The first joint of a toe, at the foot, does not move. Record: docs/people-body/feet.md, "Live foot".
import { TOES, reachOf } from '../characters/foot-form.js'

/** The present toes, each with its own far point (reach). */
export const FIRST = Object.freeze(TOES.map((t, i) => Object.freeze({ ...t, reach: reachOf(t, i) })))
/** How far a joint can move from its first place, mm; and the smallest and greatest share of a first thickness, height and nail. */
export const FREE = Object.freeze({ move: 12, thick: [0.6, 1.6], flat: [0.75, 1.25], nail: [0.5, 1.5] })
/** The box that the stored bricks fill, mm; one more on each side stays free. */
const BOX = [[96, 192], [-4, 52], [40, 144]]
const AT = ['at the foot', 'before the joint', 'at the joint', 'at the last joint', 'pad']

export const toeNode = (t) => ({ type: 'toe', id: t.n, comment: `One soft body of round cones, a pad and a nail, mm. r0 to r${t.r.length - 1}: radius ${AT.filter((_, i) => t.end || i !== 3).join(', ')}. tip: far point, height, place across the foot. flat: height against width.`,
  params: { joint: [...t.mid], ...(t.end ? { last: [...t.end] } : {}), tip: [t.reach, ...t.tip], ...Object.fromEntries(t.r.map((v, i) => ['r' + i, v])), flat: t.flat, nail: t.nail[0], wide: t.nail[1] } })

/** An edited node -> the toe. first: the toe of FIRST that it belongs to. Throws when the numbers cannot be drawn. */
export function toeOf({ params: p }, first) {
  const say = (what, lo, hi, v) => { if (!(v >= lo - 1e-9 && v <= hi + 1e-9)) throw Error(`${first.n} · ${what}: ${+v.toFixed(3)} is outside ${+lo.toFixed(2)} to ${+hi.toFixed(2)}.`); return v }
  const moved = (what, v, was) => v.map((x, k) => say(what + ' ' + 'xyz'[k], was[k] - FREE.move, was[k] + FREE.move, x)), share = (what, v, was, [lo, hi]) => say(what, lo * was, hi * was, v)
  const [reach, ...tip] = moved('tip', p.tip, [first.reach, ...first.tip])
  const t = { n: first.n, base: [...first.base], mid: moved('joint', p.joint, first.mid), ...(first.end ? { end: moved('last', p.last, first.end) } : {}), tip, r: first.r.map((v, i) => share('r' + i, p['r' + i], v, FREE.thick)), flat: share('flat', p.flat, first.flat, FREE.flat), nail: [share('nail', p.nail, first.nail[0], FREE.nail), share('wide', p.wide, first.nail[1], FREE.nail)], reach }
  const joints = [t.mid, ...(t.end ? [t.end] : []), [reach, ...tip]]
  joints.reduce((a, b, i) => { if (b[0] - a[0] < 5) throw Error(`${first.n}: joint ${i} and joint ${i + 1} are less than 5 mm apart.`); return b }, t.base)
  // The far point is the skin itself; the other joints have their thickness round them.
  joints.forEach((q, i) => { const r = Math.max(...t.r.slice(2)); q.forEach((v, k) => { const tipX = i === joints.length - 1 && k === 0; if ((k !== 1 && v - r < BOX[k][0] + 0.5) || v + (tipX ? 0 : r) > BOX[k][1] - (tipX ? 1.5 : 0.5)) throw Error(`${first.n}: it goes out of the space of the foot.`) }) })
  return t
}
