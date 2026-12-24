// The picture of the hands in the dance: relaxed forms, made by hand and not learned. Body 2 has two digits and a thumb in the right hand and none in the
// left one, so the solver cannot give these forms. The style of the dance chooses them, never the beat. Record: docs/people-body/dance.md, "Hands".
import { Matrix4 } from '../../../../trees/vendor/three.module.min.js' // the three.js of the study modules; the app has one (vite.config.js)
import { FRAMES, mirror } from '../../../docs/studies/hands/hand-skin.js?v=7'
const PALM = 4, TIP = 5, LFORE = 9, D = Math.PI / 180, MORE = 0.035 / D // links of the solver; MORE: the knuckles of the left hand bend a little more, as in rummage/figure.js
/** Bend (deg) of knuckle, middle and end joint for index, middle, ring and small finger and the thumb, and the turn of the thumb to the side (below 0: to the index finger). hanging: the resting hand of figure.js. */
export const FORMS = {
  hanging: [[24, 31, 11], [29, 34, 12], [34, 37, 13], [39, 40, 14], [18, 8, 10, -9]],
  open: [[7, 14, 5], [10, 17, 6], [14, 20, 8], [18, 23, 9], [6, 5, 6, -2]],
  loose: [[38, 46, 20], [46, 52, 23], [51, 55, 25], [54, 56, 26], [26, 16, 18, -9]],
  long: [[8, 13, 5], [22, 28, 10], [33, 38, 14], [38, 42, 16], [14, 8, 8, -9]], // the index finger is the longest line
}
const NAMES = Object.keys(FORMS)
/** The form of a hand (0 right, 1 left) for the ten numbers of a style: always the same one for the same style. */
export const formOf = (style, side) => { const x = Math.abs(Math.sin(12.9898 * style[side] + 78.233 * style[side + 3] + 37.719 * style[side + 6]) * 43758.5453); return NAMES[Math.floor((x - Math.floor(x)) * NAMES.length)] }
const bones = (bend, k, more = 0) => { const o = [new Matrix4()]
  bend.forEach((a, f) => { let m = null; for (let i = 0; i < 3; i++) { const { at, r } = FRAMES[3 * f + i], z = new Matrix4().set(r[0], r[1], r[2], at[0] * k, r[3], r[4], r[5], at[1] * k, r[6], r[7], r[8], at[2] * k, 0, 0, 0, 1); m = i ? m.clone().multiply(new Matrix4().makeTranslation(0, -FRAMES[3 * f + i - 1].long * k, 0)) : z; if (!i && a[3]) m.multiply(new Matrix4().makeRotationZ(a[3] * D)); m.multiply(new Matrix4().makeRotationX((a[i] + (i ? 0 : more)) * D)); o.push(m) } }); return o }
/** rest: the links at rest. Gives settle(dt, style) and fingers(links): the 16 bones of each hand in the world, as matrices() of rummage/figure.js takes them. */
export function dancingHands(rest) {
  const k = (rest[PALM][1] - rest[TIP][1]) / 0.08, now = [0, 1].map(() => FORMS.hanging.map((a) => a.slice())), form = ['hanging', 'hanging']
  const link = (l, b) => { const o = 12 * b; return new Matrix4().set(l[o + 3], l[o + 4], l[o + 5], l[o], l[o + 6], l[o + 7], l[o + 8], l[o + 1], l[o + 9], l[o + 10], l[o + 11], l[o + 2], 0, 0, 0, 1) }
  const f = rest[LFORE], w = rest[PALM], left = new Matrix4().makeTranslation(w[0] - f[0], w[1] - f[1], -w[2] - f[2])
  return {
    form,
    settle(dt, style) { const p = 1 - Math.exp(-dt / 0.35); now.forEach((hand, s) => { const to = FORMS[(form[s] = formOf(style, s))]; hand.forEach((a, n) => a.forEach((x, i) => { a[i] = x + (to[n][i] - x) * p })) }) },
    fingers(links) { const r = link(links, PALM), l = link(links, LFORE).multiply(left); return [bones(now[0], k).map((m) => m.premultiply(r)), mirror(bones(now[1], k, MORE)).map((m) => m.premultiply(l))] },
  }
}
