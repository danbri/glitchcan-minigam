// The kinds of clips and the rules for the result: used by ../glass.html and count.mjs. Order, code and points: ../real/shared.js.
// Record and rules: ../research/glassvoice-20261229/blind/README.md, section 2. A new set of clips needs a new VERSION, so that old codes are not read with the wrong key.
import { CLIPS } from './key.js?v=1'
import { listening } from '../real/shared.js?v=1'
export { CLIPS } from './key.js?v=1'
export { ANSWERS, DEVICES } from '../real/shared.js?v=1'
export const VERSION = 'GL5'
// what: after "Clip 3 was"; says: one sentence for the end of the page
export const KINDS = [
  { id: 'H', real: true, what: 'a real reader of audio books', says: 'Two real people who read audio books.' },
  { id: 'K', real: false, what: 'a computer: Kokoro, a neural voice', says: 'A computer: Kokoro, a neural voice that learned from many hours of speech.' },
  { id: 'P', real: false, what: 'a computer: Glassvoice, its large version', says: 'A computer: Glassvoice "Pure 3D", which calculates the sound of a throat. This is its large version.' },
  { id: 'F', real: false, what: 'a computer: Glassvoice, its small version', says: 'A computer: Glassvoice "Fast", the same with a smaller network.' },
  { id: 'O', real: false, what: 'a computer: our voice as it is today', says: 'A computer: our voice as it is today on our homepage. It also calculates the sound of a throat.' },
  { id: 'S', real: false, what: 'a computer: our voice after the training, with the new sound', says: 'A computer: our voice after four days of training, with the new sound and the rhythm of today.' },
  { id: 'B', real: false, what: 'a computer: our voice after the training, with the new sound and the new rhythm', says: 'A computer: our voice after the training, with the new sound and the new rhythm.' },
]
export const { orderOf, encode, decode, tally } = listening({ version: VERSION, clips: CLIPS, kinds: KINDS })

// The rules of the record, section 2: a list of { rule, text }: did the test work (T), Glassvoice against our voice (G), the training (V), the level of our voice (L)
export function lines(t) {
  const { H, K, P, F, O, S, B } = t
  const given = (...k) => k.every((x) => x.heard)
  const mean = (...k) => { const a = k.flatMap((x) => x.answers); return a.reduce((s, x) => s + x, 0) / a.length }
  // 1: x is clearly nearer to a person than y; -1: clearly less; 0: no clear difference
  const against = (x, y) => (x.points - y.points >= 3 ? 1 : y.points - x.points >= 3 ? -1 : 0)
  const open = (what) => ({ rule: '-', text: `Some clips have no answer, so there is no result for ${what}.` })
  if (!given(H, K)) return [open('this test')]
  if (mean(H, K) < 3.5) return [{ rule: 'T1', text: 'You did not hear the real readers and the best computer voice as people this time. So this test cannot say anything about the other voices.' }]
  const out = [{ rule: 'T2', text: 'The test worked: you heard the real readers and the best computer voice mostly as people.' }]

  if (!given(P, F, O, S, B)) out.push(open('Glassvoice against our voice'))
  else {
    const g = mean(P, F), o = mean(O, S, B), d = g - o, one = against(P, F)
    const which = one ? ` Of the two versions of Glassvoice, the ${one > 0 ? 'large' : 'small'} one was nearer to a person.` : ''
    if (d >= 1 && g >= 4) out.push({ rule: 'G1', text: 'Glassvoice sounded like a person to you, and our voice did not reach it. So a calculated throat with a small network can do it. Next: take over its way.' + which })
    else if (d >= 1) out.push({ rule: 'G2', text: 'Glassvoice was nearer to a person than our voice, but not a person. Next: test its ideas one at a time in our voice.' + which })
    else if (d <= -1) out.push({ rule: 'G4', text: 'Our voice was nearer to a person than Glassvoice. Next: keep our own way.' + which })
    else out.push({ rule: 'G3', text: 'There was no clear difference between Glassvoice and our voice. So this test gives no reason to take over its way.' + which })
  }

  if (!given(O, S, B)) out.push(open('the training of our voice'))
  else {
    const s = against(S, O), b = against(B, O)
    if (s > 0 && b > 0) out.push({ rule: 'V1', text: 'The training made our voice better: the new sound was nearer to a person with both rhythms. Next: put the new sound on the homepage after a check.' })
    else if (!s && b > 0) out.push({ rule: 'V2', text: 'Our voice was better only with the new sound and the new rhythm together. Next: repair the short vowels of the new rhythm, then use it.' })
    else if (s > 0) out.push({ rule: 'V3', text: 'The new sound made our voice better, but the new rhythm did not. Next: use only the new sound.' })
    else if (!s && !b) out.push({ rule: 'V4', text: 'The training made no clear difference. Next: no more hours of the same training.' })
    else if (b > 0) out.push({ rule: 'V6', text: 'The answers about the training do not agree, so nothing changes.' })
    else out.push({ rule: 'V5', text: 'The training made our voice worse. Next: keep the voice of today.' })
    const o = mean(O, S, B)
    out.push(o >= 4 ? { rule: 'L1', text: 'You heard our voice as a person in these short sentences.' } : o <= 2 ? { rule: 'L2', text: 'You still heard our voice as a robot.' } : { rule: 'L3', text: 'You heard our voice between a robot and a person.' })
  }
  return out
}
