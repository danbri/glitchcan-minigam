// A body as a designer or a casting director sees it, and the numbers of skin-shapes.js that give it. No GPU and no DOM.
// A design is { control: value }; a control that is not there is 0, the present body. Overall controls go from -200 to 200, body fat and frame from -100 to 300: 100 adds the girths of WAY, 200 adds them twice. Controls of a part are
// millimetres on a tape, added to what the overall controls ask for. solve() finds the numbers: it changes them until a tape round the shapes (body-tape.js) reads the wanted girths.
// The neck, the wrists, the ankles and the bones keep their size: head, hands and feet join there. Record: docs/people-body/body-design.md.
import { ANA_BODY, skinShapes } from './skin-shapes.js'
import { tape } from './body-tape.js'

/** Girths that are solved: limits in mm (adults only: the lower ones are inside 2 sd of docs/people-body/adult-measurements.md), and the number that changes each. */
export const GIRTH = Object.freeze({
  bust: { limits: [850, 1330], knob: 'breast' }, waist: { limits: [640, 1260], knob: 'waist' }, belly: { limits: [765, 1415], knob: 'navel' }, hip: { limits: [930, 1510], knob: 'hip' },
  thigh: { limits: [545, 955], knob: 'thigh' }, calf: { limits: [335, 535], knob: 'calf' }, upper: { limits: [248, 472], knob: 'upper' }, fore: { limits: [226, 344], knob: 'fore' },
})
/** Girths in mm that each overall control adds at 100, and at -100. */
const WAY = {
  soft: [{ bust: 95, waist: 125, belly: 140, hip: 115, thigh: 75, calf: 26, upper: 45, fore: 16 }, { bust: -45, waist: -75, belly: -80, hip: -75, thigh: -55, calf: -16, upper: -27, fore: -10 }],
  muscle: [{ bust: 18, waist: -6, belly: -14, hip: 6, thigh: 26, calf: 18, upper: 34, fore: 17 }, { bust: -10, waist: 4, belly: 8, hip: 0, thigh: -14, calf: -12, upper: -16, fore: -9 }],
  build: [{ bust: 55, waist: 48, belly: 45, hip: 48, thigh: 28, calf: 18, upper: 16, fore: 11 }, { bust: -48, waist: -42, belly: -40, hip: -45, thigh: -26, calf: -16, upper: -14, fore: -10 }],
  curves: [{ bust: 26, waist: -42, belly: -14, hip: 34, thigh: 12 }, { bust: -26, waist: 42, belly: 12, hip: -34, thigh: -12 }],
  balance: [{ bust: -28, waist: -6, belly: 10, hip: 42, thigh: 32, calf: 8, upper: -10, fore: -4 }, { bust: 34, waist: 8, belly: -8, hip: -42, thigh: -30, calf: -6, upper: 14, fore: 6 }],
}
/** The light end of fat and frame is already near the least adult girths, so the whole new range is on the heavy side. */
const LIGHT = [-100, 300]
const word = (id, label, low, high, about, [min, max] = [-200, 200]) => ({ id, label, low, high, about, min, max, step: 5, kind: 'look' }), size = (id, label) => ({ id, label, min: GIRTH[id].limits[0], max: GIRTH[id].limits[1], step: 5, kind: 'girth' })
/** The table for the panel: groups of controls. kind 'look': words at both ends. kind 'girth': a tape measure in mm, shown in cm. */
export const CONTROLS = Object.freeze([
  { label: 'Overall', controls: [
    word('soft', 'Body fat', 'Lean', 'Full', 'How much soft tissue covers her, and where a person carries it: most at belly, waist and hips', LIGHT), word('muscle', 'Muscle', 'Untrained', 'Strong', 'Size of the muscles of shoulders, arms, back and legs'),
    word('build', 'Frame', 'Slight', 'Solid', 'The same person with a lighter or a heavier build', LIGHT), word('curves', 'Waist', 'Straight', 'Curved', 'How much narrower the waist is than bust and hips'), word('balance', 'Weight carried', 'Upper body', 'Hips and legs', 'Where the width is: chest and arms, or hips and thighs')] },
  { label: 'Parts', controls: [size('bust', 'Bust'), size('waist', 'Waist'), size('belly', 'Belly, at the navel'), size('hip', 'Hips'), word('seat', 'Buttocks', 'Flat', 'Round', 'How far they stand out behind, at the same hip size'), size('thigh', 'Thighs'), size('calf', 'Calves'), size('upper', 'Upper arms')] },
])
export const PRESETS = Object.freeze({ Slim: { soft: -80, build: -55 }, Athletic: { soft: -45, muscle: 120 }, Strong: { soft: 15, muscle: 200, build: 80, balance: -60 }, Curvy: { soft: 55, curves: 160, seat: 80 }, Full: { soft: 180, muscle: -20, curves: 30 }, Solid: { soft: 90, build: 160, curves: -90 } })

const ALL = CONTROLS.flatMap((g) => g.controls), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), names = Object.keys(GIRTH)
const measureAll = (shapes) => { const t = tape(shapes); return Object.fromEntries(names.map((n) => [n, t.at(n)])) }
let first = null
/** The present body, measured once. */
const start = () => (first ??= (() => { const shapes = skinShapes(), cuts = measureAll(shapes); return { shapes, cuts, girths: Object.fromEntries(names.map((n) => [n, cuts[n].girth])), litres: litres(shapes) } })())

/** Only known controls with whole numbers inside their limits; zeros are left out. */
export function clean(design = {}) {
  const out = {}; for (const c of ALL) { const v = Math.round(+design[c.id] || 0); const w = c.kind === 'look' ? clamp(v, c.min, c.max) : clamp(v, c.min - c.max, c.max - c.min); if (w) out[c.id] = w }
  return out
}
/** What the tape shall read, mm. */
export function wanted(design) {
  const d = clean(design), g = { ...start().girths }
  for (const [k, [up, down]] of Object.entries(WAY)) { const v = (d[k] ?? 0) / 100; for (const [n, mm] of Object.entries(v < 0 ? down : up)) g[n] += Math.abs(v) * mm }
  for (const n of names) g[n] = clamp(g[n] + (d[n] ?? 0), ...GIRTH[n].limits)
  return g
}
/** The value of a part control that brings its girth to mm, with the other controls as they are. */
export const partFor = (design, id, mm) => { const rest = clean({ ...design, [id]: 0 }); return Math.round(mm - wanted(rest)[id]) }

/** What no tape reads: how far muscles show, thickness of fat, form of belly and buttocks, the rib cage. */
function inside(d) {
  const part = (k) => (d[k] ?? 0) / 100, soft = part('soft'), m = part('muscle'), B = structuredClone({ ...ANA_BODY })
  B.muscle = clamp((1 + (m > 0 ? 0.55 : 0.4) * m) * (1 - (soft > 0 ? 0.45 : 0.3) * soft), 0.5, 1.7); B.belly = clamp((soft > 0 ? 12 : 5) * soft - 3 * Math.max(0, m), -9, 30); B.seat = 1 + 0.11 * part('seat') + 0.03 * m
  const thick = soft > 0 ? 7 * soft : 4 * soft; B.fat.waist += thick; B.fat.hip += thick; B.fat.thigh += 0.7 * thick; B.fat.upper += 0.5 * thick
  B.size.chest *= 1 + 0.06 * part('build') + (m > 0 ? 0.045 : 0.02) * m + (soft > 0 ? 0.04 : 0.03) * soft - 0.03 * part('balance')
  return B
}
/** How a girth answers its own number (d ln girth / d ln number, measured at the present body): a step of the solver is that much larger. */
const ANSWER = { waist: 0.78, belly: 0.81, hip: 0.64, thigh: 0.88, calf: 0.89, upper: 0.91, fore: 0.93 }, BUST = { breast: 140, chest: 530, small: 0.84, large: 1.85 }
/** One change of the numbers towards the wanted girths. The breasts take the change of the bust first; the rib cage takes what is left. */
function step(B, girths, want) {
  const T = ANA_BODY.size
  for (const [n, g] of Object.entries(ANSWER)) { const k = GIRTH[n].knob; B.size[k] = clamp(B.size[k] * (want[n] / girths[n]) ** (1 / g), T[k] * 0.72, T[k] * 2.2) }
  const more = want.bust - girths.bust, was = B.breast; B.breast = clamp(was + more / BUST.breast, BUST.small, BUST.large); const left = more - (B.breast - was) * BUST.breast; B.size.chest = clamp(B.size.chest + (T.chest * left) / BUST.chest, T.chest * 0.88, T.chest * 1.36)
  B.size.knee = T.knee * (1 + 0.45 * (B.size.thigh / T.thigh - 1) + 0.3 * (B.size.calf / T.calf - 1))
}
/**
 * { shapes, numbers, cuts, want }: shapes for the picture (reshape() of suit-body.js), numbers: a body like ANA_BODY, cuts: what the tape reads now, want: what it shall read.
 * from: the result before; the first step then starts from its numbers. passes: the most measurements.
 */
export function solve(design, { from = null, passes = 9 } = {}) {
  const d = clean(design), want = wanted(d), s = start()
  if (!Object.keys(d).length) return { shapes: s.shapes, numbers: ANA_BODY, cuts: s.cuts, want }
  const B = inside(d), knobs = Object.values(GIRTH).map((g) => g.knob).filter((k) => k !== 'breast')
  const had = Object.fromEntries(names.map((n) => [n, from ? from.cuts[n].girth : s.girths[n]])), T = ANA_BODY.size
  if (from) { had.bust += ((B.size.chest - from.numbers.size.chest) / T.chest) * BUST.chest; for (const k of knobs) B.size[k] = from.numbers.size[k]; B.breast = from.numbers.breast } else had.bust += (B.size.chest / T.chest - 1) * BUST.chest
  step(B, had, want)
  for (let i = 1; ; i++) { const shapes = skinShapes(B), cuts = measureAll(shapes); if (i >= passes || names.every((n) => Math.abs(cuts[n].girth - want[n]) < 1.5)) return { shapes, numbers: structuredClone(B), cuts, want }; step(B, Object.fromEntries(names.map((n) => [n, cuts[n].girth])), want) }
}

/** Volume of trunk, legs and arms from level cuts, litres. Only differences are used: head, hands and feet are not in it. */
function litres(shapes) {
  const t = tape(shapes), J = shapes.joints; let v = 0
  for (let y = 900; y <= 1440; y += 45) v += t.trunk(y).area * 45
  for (let y = 130; y <= 850; y += 60) v += 2 * t.thigh(y, 135, [-5, y, y > 500 ? 90 : 82]).area * 60
  for (let i = 0; i < 6; i++) v += 2 * t.across(0.2 + 0.28 * i > 1 ? 1 : 0.2 + 0.16 * i).area * 0.16 * Math.hypot(...J.shoulder.map((c, k) => c - J.elbow[k]))
  return v / 1e6
}
/** Litres of the whole skin of the present body, scripts/sdf-body/measures.mjs. */
const WHOLE = 71.3, TALL = 176.2, NECK = 34.8
/** What a person outside sees or measures, cm and kg. weight: from the change of the volume, one kilogram for a litre. fat: percent from the tape formula of Hodgdon and Beckett (1984) for women; it does not see muscle. */
export function facts(result) {
  const cm = Object.fromEntries(names.map((n) => [n, result.cuts[n].girth / 10])), inch = (v) => v / 2.54
  return { height: TALL, ...cm, waistToHip: cm.waist / cm.hip, weight: WHOLE + litres(result.shapes) - start().litres, fat: 163.205 * Math.log10(inch(cm.waist + cm.hip - NECK)) - 97.684 * Math.log10(inch(TALL)) - 78.387 }
}

/** A design as text for a link: soft.40_muscle.-20_waist.-30. */
export const designText = (design) => Object.entries(clean(design)).map(([k, v]) => k + '.' + v).join('_')
export const readDesign = (text) => clean(Object.fromEntries(String(text ?? '').split('_').map((q) => q.split('.')).filter((q) => q.length === 2 && /^-?\d{1,4}$/.test(q[1]))))
