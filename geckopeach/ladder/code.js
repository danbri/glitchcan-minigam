// The steps, the order of the clips, the result code and the rule for the result: used by ../ladder.html and count.mjs.
// Record and rule: ../research/natural-20261222/ladder2/README.md. The format of the code is that of ../listen/code.js.
// A new set of clips needs a new VERSION, so that old codes are not read with the wrong key.
import { CLIPS } from './key.js?v=1'
export { CLIPS, TEXTS } from './key.js?v=1'
export const VERSION = 'GL2'

// From the text to the person. name: for the table; what: after "This was".
export const STEPS = [
  { id: '1', name: 'The voice of the homepage, from text only', what: 'the voice of the homepage, from text only' },
  { id: '2', name: 'The same voice, with the timing and melody of the real person', what: 'the voice of the homepage with the timing and melody of the real person' },
  { id: '2b', name: 'A network that learned only this person, with the timing and melody of the recording', what: 'a network that learned only this person, with the timing and melody of the recording' },
  { id: '3', name: 'Our sound engine, copying the recording as well as we could', what: 'our sound engine, copying the recording as well as we could' },
  { id: '4', name: 'The recording of the real person', what: 'the recording of the real person' },
]
export const ANSWERS = ['Not answered', 'Machine', 'In between', 'Person'] // 0 1 2 3
export const DEVICES = ['not said', 'headphones', 'phone loudspeaker', 'something else']

// The order of the clips comes from the number of the visit, so the code also holds the order: sentence after sentence, in each one the clips by chance.
export function orderOf(visit) {
  let s = (visit + 1) * 2654435761
  const random = (n) => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n)
  }
  const shuffled = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = random(i + 1)
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  const texts = shuffled([...new Set(CLIPS.map((c) => c.text))])
  return texts.flatMap((t) => shuffled(CLIPS.map((_, i) => i).filter((i) => CLIPS[i].text === t)))
}

// 75 bits as 15 letters and digits (Crockford base 32): number of the visit 16, device 2, 2 for each clip in the order of
// CLIPS, 2 free; then a check sum of 15 bits.
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const bitsOf = (v, n) => Array.from({ length: n }, (_, i) => (v >> (n - 1 - i)) & 1)
const valueOf = (bits) => bits.reduce((s, b) => s * 2 + b, 0)
function checkSum(bits) {
  let h = 2166136261
  for (const c of VERSION + bits.join('')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return bitsOf((h ^ (h >>> 15)) & 32767, 15)
}
// answers: one number 0..3 for each clip, in the order of CLIPS
export function encode({ visit, device = 0, answers }) {
  const bits = [...bitsOf(visit, 16), ...bitsOf(device, 2), ...answers.flatMap((a) => bitsOf(a, 2)), 0, 0]
  const all = [...bits, ...checkSum(bits)]
  let s = ''
  for (let i = 0; i < all.length; i += 5) s += LETTERS[valueOf(all.slice(i, i + 5))]
  return `${VERSION}-${s.slice(0, 5)}-${s.slice(5, 10)}-${s.slice(10)}`
}
// All codes in a text: { codes: [{ code, visit, device, answers }], bad: [text that looks like a code but is not] }
export function decode(text) {
  const codes = []
  const bad = []
  const found = /\b(GL[0-9])[- ]?((?:[0-9A-Z][- ]?){14}[0-9A-Z])\b/g
  for (const [code] of text.toUpperCase().replace(found, ' ').matchAll(/\bGL[0-9]-\S*/g)) bad.push(code)
  for (const [code, version, body] of text.toUpperCase().matchAll(found)) {
    const bits = [...body.replace(/[- ]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')].flatMap((c) => bitsOf(LETTERS.indexOf(c), 5))
    const data = bits.slice(0, 60)
    if (version !== VERSION || checkSum(data).join() !== bits.slice(60).join()) bad.push(code)
    else codes.push({ code, visit: valueOf(data.slice(0, 16)), device: valueOf(data.slice(16, 18)), answers: CLIPS.map((_, i) => valueOf(data.slice(18 + 2 * i, 20 + 2 * i))) })
  }
  return { codes, bad }
}

// For each step: how many Machine, In between, Person, missing; points (0, 1, 2 each); heard as: 'person', 'machine', 'between', or null if an answer is missing.
export function tally(answers) {
  return STEPS.map(({ id }) => {
    const a = CLIPS.flatMap((c, i) => (c.step === id ? [answers[i]] : []))
    const n = [1, 2, 3].map((v) => a.filter((x) => x === v).length)
    const missing = a.length - n[0] - n[1] - n[2]
    const points = n[1] + 2 * n[2]
    return { id, machine: n[0], between: n[1], person: n[2], missing, points, heard: missing ? null : points >= 6 && n[0] < 2 ? 'person' : points <= 2 ? 'machine' : 'between' }
  })
}
// The rule of the record, section 4, in plain words
const NEXT = {
  4: 'The largest step is between our sound engine and the person. The next work is on the sound engine and on the way we fit it.',
  3: 'The largest step is between the network and the sound engine. The engine can do more than the network asks for. The next work is on the network.',
  '2b': 'The largest step is between the network of one speaker and the mixed voice of the homepage. The next work is on the mix of speakers.',
  2: 'The largest step is between the timing and melody of a person and our own. The next work is on timing and melody.',
}
export function meaning(t) {
  if (t.some((s) => s.missing)) return 'Some clips have no answer, so there is no result yet. The code holds the answers that you gave.'
  if (t[4].heard !== 'person') return 'You did not hear the real person clearly as a person. So this test cannot say which part is the machine. Another try with headphones can help.'
  let best = 0
  for (let k = 4; k > 0; k--) {
    const fall = t[k].points - t[k - 1].points
    if (fall >= 3 && fall > (best && best.fall)) best = { fall, text: NEXT[t[k].id] }
  }
  if (best) return best.text
  return t[0].heard === 'person' ? 'You heard the voice of the homepage as a person, too, in these short sentences. The next test needs longer texts.' : 'There is no large step between two neighbours in the list. The answers do not point to one part.'
}
