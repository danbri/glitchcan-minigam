// The kinds of clips, their order, the result code and the rules for the result: used by ../real.html and count.mjs.
// Record and rules: ../research/natural-20261222/real/README.md, section 2. A new set of clips needs a new VERSION, so that old codes are not read with the wrong key.
import { CLIPS } from './key.js?v=1'
export { CLIPS } from './key.js?v=1'
export const VERSION = 'GL3'
export const ANSWERS = ['Not answered', 'Robot', 'Mostly robot', 'In between', 'Mostly person', 'Person'] // 0 to 5
export const DEVICES = ['not said', 'phone loudspeaker', 'headphones', 'something else']
// what: after "Clip 3 was"; says: one sentence for the end of the page
export const KINDS = [
  { id: 'A', real: true, what: 'a real person, one of those that our voice learned from', says: 'A real person, one of those that our voice learned from. This person read single sentences for a speech laboratory. The sound over 7 kHz is cut off.' },
  { id: 'B', real: true, what: 'a real reader of audio books, with the high sound cut off', says: 'A real person who reads audio books. The sound over 7 kHz is cut off, as in the first kind.' },
  { id: 'C', real: true, what: 'a real reader of audio books, with the full sound', says: 'A real person who reads audio books, with the full sound.' },
  { id: 'D', real: true, what: 'a real person in a conversation', says: 'A real person in a free conversation by internet call.' },
  { id: 'E', real: false, what: 'a computer: Kokoro, a neural voice', says: 'A computer: Kokoro, a neural voice that learned from many hours of speech.' },
  { id: 'F', real: false, what: 'a computer: man 3 of our homepage', says: 'A computer: man 3 of our homepage, at the normal rate and pitch of the page.' },
]

// The order of the clips comes from the number of the visit, so the code also holds the order. Two clips of one kind are never neighbours.
export function orderOf(visit) {
  let s = (visit + 1) * 2654435761
  const random = (n) => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n)
  }
  const a = CLIPS.map((_, i) => i)
  do {
    for (let i = a.length - 1; i > 0; i--) {
      const j = random(i + 1)
      ;[a[i], a[j]] = [a[j], a[i]]
    }
  } while (a.some((c, i) => i && CLIPS[c].kind === CLIPS[a[i - 1]].kind))
  return a
}

// 75 bits as 15 letters and digits (Crockford base 32): number of the visit 12, device 2, for each clip in the order of CLIPS the answer 3 and the switch 1; then a check sum of 13.
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const DATA = 62
export const VISITS = 4096
const bitsOf = (v, n) => Array.from({ length: n }, (_, i) => (v >> (n - 1 - i)) & 1)
const valueOf = (bits) => bits.reduce((s, b) => s * 2 + b, 0)
function checkSum(bits) {
  let h = 2166136261
  for (const c of VERSION + bits.join('')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return bitsOf((h ^ (h >>> 13)) & 8191, 13)
}
// answers: 0 to 5 for each clip, wavers: 0 or 1 for each clip, both in the order of CLIPS
export function encode({ visit, device = 0, answers, wavers }) {
  const bits = [...bitsOf(visit, 12), ...bitsOf(device, 2), ...answers.flatMap((a, i) => [...bitsOf(a, 3), +!!wavers[i]])]
  const all = [...bits, ...checkSum(bits)]
  let s = ''
  for (let i = 0; i < all.length; i += 5) s += LETTERS[valueOf(all.slice(i, i + 5))]
  return `${VERSION}-${s.slice(0, 5)}-${s.slice(5, 10)}-${s.slice(10)}`
}
// All codes in a text: { codes: [{ code, visit, device, answers, wavers }], bad: [text that looks like a code but is not] }
export function decode(text) {
  const codes = []
  const bad = []
  const found = /\b(GL[0-9])[- ]?((?:[0-9A-Z][- ]?){14}[0-9A-Z])\b/g
  for (const [code] of text.toUpperCase().replace(found, ' ').matchAll(/\bGL[0-9]-\S*/g)) bad.push(code)
  for (const [code, version, body] of text.toUpperCase().matchAll(found)) {
    const bits = [...body.replace(/[- ]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1')].flatMap((c) => bitsOf(LETTERS.indexOf(c), 5))
    const data = bits.slice(0, DATA)
    const answers = CLIPS.map((_, i) => valueOf(data.slice(14 + 4 * i, 17 + 4 * i)))
    if (version !== VERSION || checkSum(data).join() !== bits.slice(DATA).join() || answers.some((a) => a > 5)) bad.push(code)
    else codes.push({ code, visit: valueOf(data.slice(0, 12)), device: valueOf(data.slice(12, 14)), answers, wavers: CLIPS.map((_, i) => data[17 + 4 * i]) })
  }
  return { codes, bad }
}

// For each kind: its two answers, points 2 to 10, heard as 'person', 'robot' or 'middle' (null if an answer is missing), and the number of clips with the switch on.
export function tally(answers, wavers) {
  return Object.fromEntries(KINDS.map(({ id }) => {
    const mine = CLIPS.flatMap((c, i) => (c.kind === id ? [i] : []))
    const a = mine.map((i) => answers[i])
    const points = a.reduce((s, x) => s + x, 0)
    const heard = a.includes(0) ? null : points >= 8 && Math.min(...a) >= 3 ? 'person' : points <= 4 && Math.max(...a) <= 3 ? 'robot' : 'middle'
    return [id, { id, answers: a, points, heard, wavers: mine.filter((i) => wavers[i]).length }]
  }))
}
// The rules of the record, section 2: { people, computers: [E, F], waver }, each { rule, text }
export function meaning(t) {
  const { A, B, C, D, E, F } = t
  const near = (...k) => k.every((x) => x.heard === 'person')
  const none = (...k) => k.every((x) => x.heard !== 'person')
  const under = (x, y) => y.points - x.points >= 3
  const open = { rule: '-', text: 'Some clips have no answer, so there is no result for this part.' }
  const given = (...k) => k.every((x) => x.heard)
  let people = open
  if (given(A, B, C, D)) {
    if (none(A, B, C, D)) people = { rule: 'R1', text: [A, B, C, D].every((x) => x.heard === 'robot') ? 'You heard all the real people as robots. So the loudspeaker or strict answers are the cause, and this test cannot judge our voice. Next: compare two clips at a time.' : 'You did not hear any kind of real person clearly as a person. So this test cannot judge our voice. Next: compare two clips at a time, and use headphones.' }
    else if (near(B) && none(A) && under(A, B)) people = { rule: 'R2', text: 'You heard the lively readers as people, but not a person that our voice learned from. The speech that we learn from is the limit. Next: learn from other people.' + (A.heard === 'robot' && near(C, D) ? '' : ' This is a sign only, because not all the answers agree.') }
    else if (near(C) && none(A, B) && under(B, C)) people = { rule: 'R3', text: 'You heard a reader as a person with the full sound, but not with the high sound cut off. The missing high sound is a cause. Next: use the full sound for learning.' }
    else if (near(D) && none(A, B, C)) people = { rule: 'R4', text: 'You heard only the free conversation as a person. Reading aloud itself sounds like a robot to you. Next: learn from free talk.' }
    else if (near(A) && [B, C, D].some((x) => near(x))) people = { rule: 'R5', text: 'This time you heard a person that our voice learned from as a person. So the last test itself made the answers low. Next: bring our voice nearer to this person.' }
    else people = { rule: 'R6', text: 'The answers for the real people show no clear pattern.' }
  }
  let e = open
  if (given(E, C, D)) e = near(E) ? { rule: 'E1', text: 'You heard the neural voice as a person, so a computer can do it.' } : near(C, D) ? { rule: 'E2', text: 'You heard the difference between the neural voice and real people. You hear more than good computer voices give today.' } : { rule: 'E3', text: 'Nothing can be said about the neural voice.' }
  let f = open
  if (given(F, A)) f = near(F) ? { rule: 'F1', text: 'You heard our voice as a person in these short sentences. The next test needs longer texts.' } : under(F, A) ? { rule: 'F2', text: 'Our voice is clearly less like a person than a real person that it learned from. So our own engine loses something.' } : { rule: 'F3', text: 'Our voice is not clearly under a real person that it learned from.' }
  let waver = { rule: 'W7', text: 'The marks for a voice that wavers show no pattern.' }
  const m = (...k) => k.every((x) => x.wavers > 0)
  const no = (...k) => k.every((x) => x.wavers === 0)
  if (!given(A, B, C, D, E, F)) waver = open
  else if (no(A, B, C, D, E, F)) waver = { rule: 'W1', text: 'You marked no clip as a voice that wavers.' }
  else if (m(A, B, C, F)) waver = { rule: 'W2', text: 'You heard the waver in nearly all kinds. So it can come from the loudspeaker or the sound files.' }
  else if (m(A, F) && no(B, C)) waver = { rule: 'W3', text: 'You heard the waver in our voice and in a person that it learned from. So our voice learned it.' }
  else if (m(F) && no(A, B, C, D, E)) waver = { rule: 'W4', text: 'You heard the waver only in our voice. So our own engine or its timing makes it.' }
  else if (m(E, F) && no(A, B, C, D)) waver = { rule: 'W5', text: 'You heard the waver in both computer voices and in no real person.' }
  else if (m(A) && no(F, B, C)) waver = { rule: 'W6', text: 'You heard the waver in a person that our voice learned from, but not in our voice.' }
  if (/W[3-6]/.test(waver.rule) && Math.min(...[A, E, F].filter((x) => x.wavers).map((x) => x.wavers)) < 2) waver.text += ' This is a sign only, because you marked one of the two clips.'
  return { people, computers: [e, f], waver }
}
