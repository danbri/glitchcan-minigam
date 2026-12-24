// Speech -> the signal `mouth` of docs/studies/faces/drive.js. Rules made by hand, not learned; no page and no sound here. Record: docs/ana-speaks-20261224.md.
// at(s): the mouth of the voice s seconds from now (Geckospeach.mouth): { label, shut, lips (cm), strong, t (s) } or null. Before now: s below 0.
//
// 1. The jaw has a place for each sound (rad): low for "ah", high for S and T, almost shut for P, B and M. It cannot be faster than SPEED, so it starts before
//    a closing and a short vowel gets less of it.
// 2. The lips do the rest: they open or shut by the difference between the opening of the voice and the one that the jaw gives.
// 3. Round lips go by the name of the sound: the voice learned from sound only and never moves the length of its lips (0.02 to 0.05 at all times).
import { RESTING } from '../../../docs/studies/faces/expressions.js'
export const SPEED = 1.8 // rad/s, about 0.18 m/s at the front teeth. A choice.
const CLOSED = 0.022, PAUSE = 0.01, STAYS = 0.012, HOLD = 0.15, SHORT = 0.045, FULL = 1
const JAW = {
  AA: 0.2, AE: 0.18, AY: 0.18, AW: 0.18, AO: 0.15, OY: 0.13, EH: 0.12, AH: 0.1, OW: 0.09, EY: 0.08, ER: 0.07, IH: 0.065, UH: 0.065, IY: 0.05, UW: 0.055,
  S: 0.03, Z: 0.03, SH: 0.035, ZH: 0.035, CH: 0.035, JH: 0.035, F: 0.04, V: 0.04, T: 0.045, D: 0.045, DX: 0.06, N: 0.05, L: 0.065, TH: 0.05, DH: 0.05,
  K: 0.075, G: 0.075, NG: 0.07, HH: 0.09, Y: 0.05, W: 0.05, R: 0.055, P: 0.07, B: 0.07, M: 0.07,
}
const ROUND = { UW: 0.8, W: 0.8, OW: 0.65, UH: 0.4, AO: 0.4, OY: 0.35, AW: 0.25, SH: 0.5, ZH: 0.5, CH: 0.5, JH: 0.5, R: 0.35, ER: 0.3 }
const LIPS_FIRST = 0.035, LIPS_SHUT = 0.055 // s: a muscle of the face and the skin over it need this time (RISE, FALL and SKIN in face.js); to press the lips together they start a little sooner
// The mesh of Ana, measured with still faces: mm between the lips for each rad of the jaw, and for the whole pull of the muscles that open, shut or round the lips.
const PER_RAD = 63, FROM = 0.018, OPENS = 4.2, SHUTS = 2.4, CLOSES = 3.3, FLOOR = 2.5, WIDE = 4.5, BOOST = 1.5
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/** True while the lips are shut in the sound: a P or B until it opens, an M. */
export const lipsShut = (m) => !!m && (m.label === 'M' || (m.shut && (m.label === 'P' || m.label === 'B')))
const wanted = (m) => (!m?.label ? PAUSE : lipsShut(m) ? CLOSED : (JAW[m.label] ?? 0.06) * (m.strong ? 1 : 0.9))

/** The angle of the jaw at the time s: the lowest line over which no slope is steeper than SPEED, then a mean over 40 ms, so that it has no corners. */
export function jawAt(at, s = 0) {
  const now = at(s); if (!now) return PAUSE
  const off = now.t - Math.floor(now.t * 100) / 100, J = [] // the samples stand still on the clock of the voice; else the jaw trembles
  for (let k = -11; k <= 12; k++) J.push([k / 100 - off, wanted(at(s + k / 100 - off))])
  let sum = 0
  for (const [d, w] of MEAN) { let low = 1; for (const [t, v] of J) low = Math.min(low, v + SPEED * Math.max(0, Math.abs(t - d) - (v === CLOSED ? STAYS : 0))); sum += w * low }
  return sum / 9
}
const MEAN = [[-0.02, 1], [-0.01, 2], [0, 3], [0.01, 2], [0.02, 1]]

/** Before she speaks: a breath through lips that are a little apart. */
export const READY = { jaw: 0.035, shut: 0, open: 0.4, round: 0 }

/** The signal now, or null in silence: then the reflexes have the mouth. */
export function mouthOf(at) {
  if (![-0.12, -0.06, 0, 0.06, 0.12].some((s) => at(s)?.label)) return null
  const jaw = jawAt(at), next = at(LIPS_FIRST), m = next?.label ? next : at(0.1) /* after a pause the mouth opens before the sound */, small = (x) => clamp((1.2 - x.lips) / 0.7)
  let round = 0; for (const s of [0, 0.03, 0.06, 0.09]) { const x = at(s); if (x?.label) round += ((ROUND[x.label] ?? 0) * small(x)) / 4 }
  const short = lipsShut(at(-0.03))
  if (lipsShut(m) || lipsShut(at(short ? SHORT : LIPS_SHUT))) return { jaw, shut: lipsShut(at(LIPS_FIRST - 0.03)) ? HOLD : 1, open: 0, round }
  if (!m?.label) return { jaw, shut: 0, open: 0, round }
  const more = Math.max(m.strong && JAW[m.label] >= 0.12 ? WIDE : FLOOR, 8 * m.lips) + CLOSES * round - PER_RAD * Math.max(0, jawAt(at, LIPS_FIRST) - FROM) + (lipsShut(at(LIPS_FIRST - 0.05)) ? BOOST : 0) // mm that the lips themselves must add
  return { jaw, shut: clamp(-more / SHUTS, 0, m.label === 'F' || m.label === 'V' ? 0.4 : 0.2), open: Math.max(short && lipsShut(at(0.1)) ? FULL : 0, clamp(more / OPENS, 0, 0.8)), round }
}

/** The mood while she speaks: brows and eyes keep all of it. Round the mouth she has her resting face and a small part of the mood: with a full smile no P, B or M could shut the lips. */
export function moodOf(set, mouth) {
  if (!mouth) return set
  const both = (v = 0) => (Array.isArray(v) ? v : [v, v]), out = { ...RESTING.Ana }
  for (const [k, v] of Object.entries(set)) if (!OPENERS.test(k)) out[k] = UPPER.test(k) ? v : both(out[k]).map((a, i) => Math.max(a, a + SOME * (both(v)[i] - a)))
  return out
}
const UPPER = /^(frontalis|corrugator|procerus|oculi|levatorPalpebrae)/, OPENERS = /^(openers|levatorLabii|depressorLabii)$/, SOME = 0.1

/** The next signal, but the jaw starts from where it was: also after an open smile, or when a sound begins late. dt: s. */
export function follow(last, next, dt) {
  const most = 1.9 * dt, from = last?.jaw ?? next.jaw
  return { ...next, jaw: Math.min(from + most, Math.max(from - most, next.jaw)) }
}
/** The air in her chest, in the unit of breathing.js (0.35 is a quiet breath): in when she has no sound, slowly out in speech. */
export const breathAt = (air, m, dt) => (m?.label ? Math.max(0.05, air - 0.08 * dt) : air + (0.5 - air) * (1 - Math.exp(-dt / 0.18)))

/** The text that she says, as one short line. */
export const LONGEST = 200
export const clean = (text) => String(text ?? '').replace(/[\s\p{Cc}]+/gu, ' ').trim().slice(0, LONGEST).trim()
