// Speech -> the pose of tongue, soft palate, tongue bone and larynx (voice-forms.js). DESIGNED rules, not learned and not measured on a person: the voice (geckopeach/geckospeach.js) has
// no muscles. It says which sound is heard now, how near the tip and the body of the tongue are, how open the way to the nose is, and the pitch; the rest is a table by hand here.
// No page and no sound. at(s): Geckospeach.mouth, as in speech-mouth.js. Record: docs/voice-muscles-20261229.md.
import { RESTING_TOP, STILL } from './voice-forms.js'
import { VOICE_IDS } from './voice-muscle-list.js'
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
/** Upper side of the tongue from the tip to the root, [z, y] cm, in the frame of the head. From the usual drawings of phonetics; heights are fitted to her own palate. */
const TOP = {
  IY: [[9.6, -4.15], [9.2, -3.4], [8.5, -2.6], [7.6, -2.24], [6.5, -2.24], [5.65, -2.65], [5.1, -3.6], [4.9, -5.0], [4.8, -6.3], [4.65, -7.05]],
  EH: [[9.5, -4.45], [9.05, -3.95], [8.35, -3.3], [7.4, -2.9], [6.3, -2.9], [5.35, -3.3], [4.65, -4.2], [4.35, -5.3], [4.3, -6.5], [4.45, -7.15]],
  AA: [[9.3, -5.0], [8.8, -4.6], [8.0, -4.2], [7.0, -3.85], [5.9, -3.55], [4.75, -3.65], [3.85, -4.4], [3.42, -5.5], [3.5, -6.65], [4.05, -7.4]],
  AO: [[9.2, -4.9], [8.7, -4.55], [7.95, -4.05], [6.95, -3.5], [5.85, -3.05], [4.7, -3.15], [3.85, -3.95], [3.5, -5.2], [3.6, -6.5], [4.1, -7.3]],
  UW: [[9.05, -4.5], [8.6, -4.15], [7.9, -3.55], [7.0, -2.85], [6.0, -2.28], [5.1, -2.38], [4.4, -3.1], [4.15, -4.5], [4.15, -6.1], [4.35, -7.05]],
  AH: [[9.5, -4.3], [9.0, -3.8], [8.3, -3.2], [7.3, -2.85], [6.2, -2.85], [5.1, -3.2], [4.35, -4.1], [4.0, -5.3], [4.0, -6.5], [4.25, -7.15]],
  T: [[9.65, -2.85], [9.2, -2.42], [8.5, -2.3], [7.5, -2.42], [6.4, -2.65], [5.3, -3.0], [4.5, -3.9], [4.15, -5.1], [4.1, -6.35], [4.3, -7.1]],
  S: [[9.68, -3.25], [9.25, -2.72], [8.55, -2.5], [7.5, -2.5], [6.4, -2.6], [5.3, -3.0], [4.5, -3.9], [4.15, -5.1], [4.1, -6.35], [4.3, -7.1]],
  SH: [[9.2, -3.45], [8.85, -2.75], [8.2, -2.2], [7.3, -2.08], [6.3, -2.3], [5.3, -2.8], [4.55, -3.8], [4.2, -5.0], [4.15, -6.3], [4.35, -7.1]],
  L: [[9.65, -2.85], [9.2, -2.5], [8.45, -2.85], [7.4, -3.2], [6.2, -3.05], [5.05, -3.25], [4.25, -4.1], [3.9, -5.25], [3.95, -6.5], [4.2, -7.15]],
  R: [[8.95, -3.1], [8.75, -2.85], [8.15, -2.6], [7.2, -2.45], [6.2, -2.6], [5.1, -3.1], [4.2, -4.0], [3.85, -5.15], [3.9, -6.4], [4.2, -7.1]],
  TH: [[10.35, -4.15], [9.75, -3.65], [8.9, -3.1], [7.7, -2.8], [6.45, -2.8], [5.35, -3.15], [4.55, -4.0], [4.2, -5.15], [4.15, -6.4], [4.35, -7.1]],
  K: [[9.2, -4.4], [8.7, -3.85], [8.0, -3.1], [7.0, -2.25], [6.05, -1.72], [5.15, -1.6], [4.45, -2.5], [4.2, -4.5], [4.15, -6.15], [4.3, -7.05]],
}
/** sound -> [upper side, how much it moves the sounds beside it, tongue bone [forward, up] cm, larynx up cm, sides up, groove, narrow]. A sound made with the lips alone has no row: its neighbours have the tongue. */
const row = (top, hold, hyoid = [0, 0], lift = 0, sides = 0, groove = 0, narrow = 0) => ({ top: TOP[top], hold, hyoid, lift, sides, groove, narrow })
const SOUND = {
  IY: row('IY', 1, [0.4, 0.25], 0.12, 0.7), IH: row('EH', 0.8, [0.25, 0.12], 0.05, 0.5), EY: row('EH', 0.9, [0.3, 0.12], 0.05, 0.5), EH: row('EH', 0.9, [0.15, 0], 0, 0.2), AE: row('EH', 1, [0, -0.1], 0.05), AY: row('AA', 0.9, [-0.1, -0.1], 0), AW: row('AA', 0.9, [-0.15, -0.1], -0.05),
  AA: row('AA', 1, [-0.25, -0.12], 0.05), AO: row('AO', 1, [-0.2, -0.1], -0.1), OW: row('AO', 0.9, [-0.15, 0], -0.15), OY: row('AO', 0.9, [-0.1, 0], -0.1), UH: row('UW', 0.7, [-0.1, 0.05], -0.15), UW: row('UW', 1, [-0.1, 0.1], -0.3), AH: row('AH', 0.6), ER: row('R', 1, [0, 0.05], -0.1, 0.4),
  T: row('T', 1, [0.15, 0.1], 0, 0.6), D: row('T', 1, [0.15, 0.1], -0.08, 0.6), DX: row('T', 0.9, [0.1, 0.1], 0, 0.5), N: row('T', 1, [0.15, 0.1], 0, 0.6), S: row('S', 1.1, [0.15, 0.1], 0, 0.9, 0.55), Z: row('S', 1.1, [0.15, 0.1], -0.05, 0.9, 0.55), TH: row('TH', 1.1, [0.2, 0], 0, 0.4), DH: row('TH', 1, [0.2, 0], 0, 0.4),
  SH: row('SH', 1.1, [0.1, 0.15], 0, 0.9, 0.4), ZH: row('SH', 1.1, [0.1, 0.15], 0, 0.9, 0.4), CH: row('SH', 1.1, [0.1, 0.15], 0, 0.9, 0.35), JH: row('SH', 1.1, [0.1, 0.15], 0, 0.9, 0.35), L: row('L', 1, [0, 0], 0, -0.5, 0, 1), R: row('R', 1, [0, 0.05], -0.1, 0.5), Y: row('IY', 1, [0.4, 0.25], 0.1, 0.7), W: row('UW', 1, [-0.1, 0.1], -0.3),
  K: row('K', 1.1, [-0.05, 0.3], 0.1, 0.5), G: row('K', 1.1, [-0.05, 0.3], 0.05, 0.5), NG: row('K', 1.1, [-0.05, 0.3], 0.05, 0.5),
}
const REST = { top: RESTING_TOP, hold: 0.25, hyoid: [0, 0], lift: 0, sides: 0, groove: 0, narrow: 0 }, TIP = new Set('T D N DX L'.split(' ')), BODY = new Set('K G NG'.split(' '))
const VOICED = new Set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW B D G DX V DH Z ZH JH M N NG L R W Y'.split(' ')), NOSE = new Set('M N NG'.split(' '))
const NEAR = [-0.05, -0.03, -0.01, 0.01, 0.03, 0.05, 0.075, 0.1].map((s) => [s, Math.exp(-(((s - 0.015) / 0.045) ** 2))]) // a sound starts before it is heard, and a neighbour colours it

/** Pitch as 0 (low) to 1 (high): two thirds of an octave under and over the middle of this voice, Hz. */
export const MIDDLE = 105
export const pitchOf = (hz) => (hz > 0 ? clamp(0.5 + Math.log2(hz / MIDDLE) / 1.33) : 0.4)

/** at(s): the voice s seconds from now, or null. hz: the pitch now, 0 without voice. open: angle of the jaw, rad. Null at(0): she does not speak; then she breathes through the nose. */
export function voicePose(at = null, hz = 0) {
  const m = at?.(0); if (!m) return STILL
  const top = RESTING_TOP.map(() => [0, 0]), hyoid = [0, 0]; let all = 0, lift = 0, sides = 0, groove = 0, narrow = 0, rest = 0, voiced = 0, breath = 0, said = 0, sum = 0
  for (const [s, w] of NEAR) {
    const x = at(s), r = x?.label ? SOUND[x.label] : REST; sum += w; if (x?.label) { said += w; if (VOICED.has(x.label)) voiced += w; else if (!x.shut) breath += w }; if (!r) continue
    const k = w * r.hold; all += k; r.top.forEach(([z, y], i) => { top[i][0] += k * z; top[i][1] += k * y }); hyoid[0] += k * r.hyoid[0]; hyoid[1] += k * r.hyoid[1]; lift += k * r.lift; sides += k * r.sides; groove += k * r.groove; narrow += k * r.narrow; if (r === REST) rest += k
  }
  if (!all) { all = 1; rest = 1; RESTING_TOP.forEach((p, i) => (top[i] = [...p])) }
  for (const p of top) { p[0] /= all; p[1] /= all } for (const k of [0, 1]) hyoid[k] /= all; [lift, sides, groove, narrow, rest] = [lift, sides, groove, narrow, rest].map((v) => v / all); voiced /= sum; breath /= sum; said /= sum
  // The voice says how near the tongue is: at a touch the forms touch too.
  const press = (form, share, k) => form.forEach(([z, y], i) => { const w = share[i] * k; top[i][0] += (z - top[i][0]) * w; top[i][1] += (y - top[i][1]) * w })
  if (TIP.has(m.label)) press(TOP[m.label === 'L' ? 'L' : 'T'], [1, 1, 0.7, 0.3, 0, 0, 0, 0, 0, 0], smooth(0.8, 0.98, m.tip)); if (BODY.has(m.label)) press(TOP.K, [0, 0, 0.2, 0.6, 1, 1, 0.8, 0.4, 0, 0], smooth(0.8, 0.98, m.body))
  const p = voiced > 0.05 ? pitchOf(hz) : 0.4, stretch = p * (0.35 + 0.65 * voiced), open = clamp(0.06 + 0.55 * breath + 0.7 * (1 - said) * (1 - voiced)), velum = Math.max(clamp(m.velum), (1 - said) * 0.9), high = (i) => clamp((RESTING_TOP[i][1] < top[i][1] ? 1 : 0) * (top[i][1] - RESTING_TOP[i][1]) / 0.6)
  lift = lift + 0.9 * (p - 0.4) * voiced
  const forward = clamp((top[7][0] - 4.0) / 0.8), back = clamp((4.1 - top[7][0]) / 0.6), up = clamp(high(5) + 0.5 * high(4)), low = clamp((-2.9 - top[4][1]) / 0.7), tip = clamp((top[0][1] + 3.85) / 0.9)
  const act = { ...STILL.act, tongue: clamp(0.15 + 0.8 * tip + 0.3 * groove), genioglossus: 0.1 + 0.9 * forward, hyoglossus: clamp(0.05 + 0.6 * low + 0.6 * back), styloglossus: 0.05 + 0.9 * up, mylohyoid: clamp(0.1 + 0.5 * tip + 0.7 * up + 0.4 * forward), geniohyoid: clamp(0.05 + 2 * hyoid[0]), stylohyoid: clamp(0.05 + 2.2 * Math.max(0, hyoid[1]) + 0.4 * back), palate: 0.2 + 0.4 * (1 - velum), levatorveli: 1 - velum, thyrohyoid: clamp(0.1 + 1.3 * lift), sternothyroid: clamp(0.1 - 1.6 * lift), cricothyroid: clamp(1.15 * stretch - 0.1), vocalfolds: voiced * (0.75 - 0.45 * p), foldsshut: voiced * 0.8, foldsopen: clamp(open - 0.1) }
  return { top, rest, hyoid, lift, stretch, open, velum, groove, sides, narrow, lid: 0.35 * forward - 0.35 * back, act }
}
/** A still sound for a check or a picture: the same rules with one sound held. */
export const heldSound = (label, { hz = VOICED.has(label) ? MIDDLE : 0, shut = 'P T K B D G'.split(' ').includes(label), tip = TIP.has(label) ? 1 : 0.5, body = BODY.has(label) ? 1 : 0.4, velum = NOSE.has(label) ? 1 : 0, beside = null } = {}) => voicePose((s) => ({ t: s, label: beside && !SOUND[label] && Math.abs(s) > 0.02 ? beside : label, shut, tip, body, velum, lips: 1, strong: 1 }), hz)
if (VOICE_IDS.some((id) => STILL.act[id] === undefined)) throw Error('A muscle has no activation')
/** The pose goes to the next one in some hundredths of a second, so that nothing jumps when she begins or stops. dt: s. */
export function followPose(last, next, dt) {
  if (!last) return next; const k = 1 - Math.exp(-dt / 0.022), go = (a, b) => (typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((v, i) => go(v, b[i])) : Object.fromEntries(Object.keys(b).map((q) => [q, go(a[q] ?? b[q], b[q])]))); return go(last, next)
}
/** The pitch at the time t (s) of a score, from the times at which the vocal folds shut; 0 where they do not. */
export function hertz(closings, t) {
  if (!closings?.length || !(t >= 0)) return 0; let a = 0, b = closings.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (closings[m] <= t) a = m; else b = m - 1 }
  const long = closings[a + 1] - closings[a]; return closings[a] <= t && long > 0 && long < 0.025 && t - closings[a] < 0.03 ? 1 / long : 0
}
