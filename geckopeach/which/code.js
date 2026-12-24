// The kinds of clips and the rules for the result: used by ../which.html and count.mjs. Order, code and points: ../real/shared.js.
// Record and rules: ../research/natural-20261222/which/README.md, section 2. A new set of clips needs a new VERSION, so that old codes are not read with the wrong key.
import { CLIPS } from './key.js?v=1'
import { listening } from '../real/shared.js?v=1'
export { CLIPS } from './key.js?v=1'
export { ANSWERS, DEVICES } from '../real/shared.js?v=1'
export const VERSION = 'GL4'
// what: after "Clip 3 was"; says: one sentence for the end of the page
export const KINDS = [
  { id: 'R', real: true, what: 'a real person, one of those that our voice learned from', says: 'A real person, one of those that our voice learned from. Nothing was changed.' },
  { id: 'HH', real: true, what: 'the same real person, sent through our tool with no change of the times and the pitch', says: 'The same real person. The recording went through a tool that can change the times and the pitch, but it changed nothing.' },
  { id: 'HO', real: false, what: 'the real person with the rhythm and melody of our computer voice', says: 'The sound of the real person, with the rhythm and melody of our computer voice.' },
  { id: 'HX', real: true, what: 'the real person with the rhythm and melody of another real person', says: 'The sound of the real person, with the rhythm and melody of another real person who read the same sentence.' },
  { id: 'OH', real: false, what: 'our computer voice with the rhythm and melody of the real person', says: 'The sound of our computer voice, with the rhythm and melody of the real person.' },
  { id: 'OO', real: false, what: 'our computer voice with its own rhythm and melody', says: 'Our computer voice from text: its own sound, and its own rhythm and melody. It is slower and higher than on our homepage, and its melody is newer.' },
  { id: 'K', real: false, what: 'our sound engine, moved by a program to copy a recording of the real person', says: 'Our sound engine alone. A program moved all its controls until it was as near as possible to the recording.' },
  { id: 'P', real: true, what: 'another real person, a reader of audio books', says: 'Two other real people who read audio books.' },
]
export const { orderOf, encode, decode, tally } = listening({ version: VERSION, clips: CLIPS, kinds: KINDS })

// The rules of the record, section 2: a list of { rule, text }: did the test work (T), sound or rhythm (W), the engine (K), the check with other people (P)
export function lines(t) {
  const { R, HH, HO, HX, OH, OO, K, P } = t
  const near = (...k) => k.every((x) => x.heard === 'person')
  const under = (x, y) => y.points - x.points >= 3
  const given = (...k) => k.every((x) => x.heard)
  const open = (what) => ({ rule: '-', text: `Some clips have no answer, so there is no result for ${what}.` })
  if (!given(R)) return [open('this test')]
  if (!near(R)) return [{ rule: 'T1', text: 'You did not hear the real person as a person this time. So this test cannot say anything about our voice.' }]
  const out = []

  if (!given(HH, HX)) out.push(open('the check of our tool'))
  else if (!near(HH)) out.push({ rule: 'T2', text: 'Our tool alone made the real person less human. So this test cannot judge our rhythm and melody, only our sound.' })
  else if (!near(HX)) out.push({ rule: 'T3', text: 'The real person with the rhythm of another person did not sound clearly like a person. So a change alone costs something, and our rhythm is compared with that.' })
  else out.push({ rule: 'T4', text: 'The test worked: you heard the real person as a person, also after a change to the rhythm of another person.' })

  if (!given(HH, HX, HO, OH, OO)) out.push(open('sound or rhythm'))
  else {
    const tool = near(HH)
    const sound = !near(OH) && under(OH, R)
    const rhythm = tool && !near(HO) && under(HO, HX)
    // An order of the two falls needs 3 points also between the two kinds themselves: HO cannot fall far if HX is low already
    const more = R.points - OH.points - (HX.points - HO.points), first = Math.sign(more) * Math.min(Math.abs(more), Math.max(0, Math.sign(more) * (HO.points - OH.points)))
    if (near(OO) && (sound || rhythm)) out.push({ rule: 'W9', text: 'The answers do not agree: our voice alone passed, but a part of it did not. So no part can be named.' })
    else if (tool && sound && near(HO)) out.push({ rule: 'W1', text: 'The robot is in our sound. Our rhythm and melody passed with a human sound. Next: a better sound.' })
    else if (rhythm && near(OH)) out.push({ rule: 'W2', text: 'The robot is in our rhythm and melody. Our sound passed with a human rhythm. Next: better timing and melody.' })
    else if (sound && rhythm) out.push({ rule: 'W3', text: 'The robot is in both, our sound and our rhythm and melody. ' + (first >= 3 ? 'The sound loses more. Next: a better sound.' : first <= -3 ? 'The rhythm and melody lose more. Next: better timing and melody.' : 'Which one loses more is not clear.') })
    else if (tool && near(OH, HO, OO)) out.push({ rule: 'W5', text: 'Our voice passed in these clips. They are slower and higher than on our homepage. So the setting of the homepage, or its older melody, can be the robot.' })
    else if (tool && near(OH, HO)) out.push({ rule: 'W4', text: 'Our sound passed, and our rhythm and melody passed, but not both together. Next: a better sound, because it can carry our melody.' })
    else if (sound) out.push({ rule: 'W7', text: 'The robot is in our sound. For our rhythm and melody the answers are not clear.' })
    else if (rhythm) out.push({ rule: 'W8', text: 'The robot is in our rhythm and melody. For our sound the answers are not clear.' })
    else out.push({ rule: 'W6', text: 'The answers show no clear pattern for sound and rhythm.' })
  }

  if (!given(K, OH)) out.push(open('our sound engine'))
  else if (near(K) && !near(OH) && under(OH, K)) out.push({ rule: 'K1', text: 'Our sound engine can sound like a person. The network that controls it does not use it well enough.' })
  else if (!near(K) && under(K, R)) out.push({ rule: 'K2', text: 'Our sound engine is a limit, or our way to fit it to a recording. A better network alone does not repair this.' })
  else if (near(K, OH)) out.push({ rule: 'K3', text: 'With the rhythm of a real person, our sound engine and the network that controls it passed.' })
  else out.push({ rule: 'K4', text: 'Nothing can be said about our sound engine alone.' })

  if (!given(P)) out.push(open('the other real people'))
  else if (!near(P)) out.push({ rule: 'P0', text: 'You did not hear the two other real people clearly as people. So your answers were strict, and "person" was hard to reach for all clips.' })
  return out
}
