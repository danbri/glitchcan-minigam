// The sound lab (lab.html): sliders, ready mixes, sentences and the settings code. No sound here.
// Ranges and start values: PHYSICS (physics.js, the voice itself) and PARAMS (polish.js, Web Audio after the voice). Record: research/lab-20261224/README.md
import { PHYSICS } from './physics.js'
import { PARAMS } from './polish.js?v=20261229folds'

const OWN = { rate: { off: 1.3, min: 0.6, max: 1.6, step: 0.05 }, pitch: { off: 0.8, min: 0.6, max: 1.4, step: 0.05 }, sense: { off: 0, min: 0, max: 1, step: 1 }, repair: { off: 0, min: 0, max: 2, step: 1 } } // rate and pitch: the owner's choice by ear, 2026-12-24
const two = (v) => v.toFixed(2)
const one = (v) => v.toFixed(1)
const dB = (v) => `${v > 0 ? '+' : ''}${v} dB`.replace('-', '\u2212')
// `key`: the letter in the code. Never give a letter another meaning.
const slider = (id, key, name, hint, text) => {
  const q = OWN[id] || PHYSICS[id] || PARAMS[id]
  return [id, { key, name, hint, text, min: q.min, max: q.max, step: q.step || 0.1, off: q.off ?? q.value }]
}
export const SLIDERS = [
  ['Rhythm and pitch', [
    slider('rate', 's', 'Speed', 'Slow or fast.', two),
    slider('pitch', 'p', 'Pitch', 'Low or high voice.', two),
    slider('sense', 'v', 'Sentence melody', 'Left: as on the homepage. Right: a new melody and rhythm, with softer ends of sentences.', (v) => (v ? 'new' : 'today')),
    slider('melody', 'm', 'Melody', 'Flat, or up and down more. 1 = homepage.', one),
    slider('contrast', 'r', 'Rhythm', 'Even beats, or long and short syllables. 1 = homepage.', one),
    slider('effort', 'e', 'Emphasis', 'Important words get louder and brighter; the end of a phrase falls.', one),
  ]],
  ['Body and breath', [
    slider('repair', 'k', 'Vocal folds', 'Today: as on the homepage. Repair 1: a fuller low voice. Repair 2: also a sharp closing of the folds, and breath in time with it.', (v) => ['today', 'repair 1', 'repairs 1 and 2'][v]),
    slider('breath', 'b', 'Breath', 'Air in before a sentence, soft air out after it.', one),
    slider('folds', 'f', 'Rough voice', 'Small shakes, some creak at the ends. Clear from about 2. Under 0: smoother, but hard to hear.', one),
    slider('clarity', 'c', 'Mouth', 'Lazy, or very clear, movements of the tongue and lips. 1 = homepage.', one),
  ]],
  ['Room and microphone', [
    slider('room', 'h', 'Room', 'Dry, or an echo of walls near him.', two),
    slider('top', 't', 'Top', 'Hiss and buzz at the top: dark or bright.', dB),
    slider('soft', 'q', 'Softening', 'Loud and quiet parts nearer together, warmer.', two),
  ]],
  ['More', [
    slider('body', 'o', 'Chest', 'Low sound through the neck and chest.', one),
    slider('near', 'n', 'Near the microphone', 'More low sound, as when he is very near. Darker on a phone.', dB),
    slider('tone', 'w', 'Room tone', 'Quiet air noise of a room while he speaks.', two),
    slider('presence', 'x', 'Presence', 'The hard middle of the sound: soft or sharp.', dB),
    slider('size', 'z', 'Room size', 'Small and short, or large and long. Only with Room.', two),
  ]],
].map(([g, s]) => [g, Object.fromEntries(s)])
// Another reading of the same text: the draw of the melody (option `seed` of score() is reading - 1). 1 = the homepage. Not a slider, but in the code: G1a3.
export const READING = { key: 'a', min: 1, max: 999, step: 1, off: 1 }
const ALL = Object.assign({}, ...SLIDERS.map((g) => g[1]), { reading: READING })

// All values: the start ones, with changes.
export const start = (v = {}) => ({ ...Object.fromEntries(Object.entries(ALL).map(([k, s]) => [k, s.off])), ...v })

export const MIXES = {
  Plain: {},
  'Living voice': { breath: 1.5, folds: 1.5, effort: 1.5, melody: 1.3 },
  'In a room': { room: 0.45, size: 0.3, top: -6, tone: 0.3 },
  'All, moderate': { breath: 1, folds: 1, effort: 1, melody: 1.2, contrast: 1.2, room: 0.35, size: 0.3, presence: -3, top: -9, soft: 0.3 },
}

export const TEXTS = {
  Hello: 'Hello. I am a physical model of a human voice, speaking in your browser. Is that clear enough?',
  Story: 'The old harbour was quiet when we arrived, and the last ferry had already gone. Nobody had told us, so we sat on the wall and laughed.',
  Question: 'Are you coming with us tomorrow? I can wait, but not for long.',
  Weather: 'Tonight it will rain in the west. By Tuesday morning most places will be dry, with a cold wind from the north.',
  'S sounds': 'She closed the small glass door softly, and said it was only the sea.',
}

// Settings code: G1, then letter and number for each slider that is not at its start, and for the reading: G1b1.5t-9a3
export const encode = (v) => 'G1' + Object.entries(ALL).filter(([k, s]) => v[k] !== s.off).map(([k, s]) => s.key + +v[k].toFixed(2)).join('')
export function decode(code) {
  const c = code.toLowerCase().replace(/\s/g, '').replace(/[\u2212\u2013]/g, '-')
  if (!/^g1([a-z]-?\d*\.?\d+)*$/.test(c)) throw new Error('not a settings code')
  const v = start()
  for (const [, key, x] of c.slice(2).matchAll(/([a-z])(-?[\d.]+)/g)) {
    const q = Object.entries(ALL).find(([, s]) => s.key === key)
    if (!q) throw new Error('unknown letter ' + key)
    const [k, s] = q
    v[k] = Math.min(s.max, Math.max(s.min, +(s.min + Math.round((x - s.min) / s.step) * s.step).toFixed(2)))
  }
  return v
}
