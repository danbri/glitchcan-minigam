// Task 'face': she stands on her own muscles (push.js) and her face has a mood. Expressions are sets of muscle activation (docs/studies/faces/expressions.js);
// the state of her body acts through the designed reflexes of docs/studies/faces/drive.js. Record: docs/people-body/faces.md.
import { STARTS } from '../../../docs/studies/faces/expressions.js'
import { push } from './push.js'
const FEEL = [['danger', 'Danger', 0], ['effort', 'Effort', 0], ['tired', 'Tiredness', 0], ['arousal', 'Excitement', 0.3], ['vent', 'Need for air', 0.1], ['dry', 'Dry mouth and eyes', 0.15], ['busy', 'Attention', 0], ['cold', 'Cold air', 0]]

export async function face(who, options) {
  const body = await push(who, options)
  let name = 'Relaxed', mood = {}
  const more = {
    name: 'face',
    /** Activation of face muscles, and the body state that a person chose: both go to the reflexes (actor.js). */
    get expression() { return STARTS[name] },
    get mood() { return mood },
    get says() { const s = body.says; return s === 'Standing' ? name : s },
    actions: [
      { id: 'startle', label: () => 'Startle', run: (ana) => ana.face.push(0.9) },
      { id: 'blink', label: () => 'Blink', run: (ana) => ana.face.reflex.blink() },
    ],
    settings: [
      { id: 'expression', label: 'Mood', main: true, choices: Object.keys(STARTS).filter((k) => k !== 'Rest').map((k) => [k, k]), get: () => name, set: (v) => { name = v } },
      ...FEEL.map(([k, label, rest]) => ({ id: k, label, range: [0, 1, 0.05], get: () => mood[k] ?? rest, set: (v) => { mood = { ...mood, [k]: v } } })),
    ],
  }
  return Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(body), ...Object.getOwnPropertyDescriptors(more) })
}
