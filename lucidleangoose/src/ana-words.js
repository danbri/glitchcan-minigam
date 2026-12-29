// The scene of #ana in words, for a person who does not see the picture. describe(): one description of who, where and what, on the 3D view (aria-describedby).
// Speaker: the short state text ("She has an apple") for a live line: said when it stays, not for each change. Why: docs/people-body/words.md.
const WHO = 'Ana, a woman of 33 with reddish brown, shoulder-length hair and green eyes'
const WHERE = { studio: 'in an empty studio with a plain blue-green wall', orchard: 'in an orchard, between rows of apple trees in the grass' }
const DOES = {
  push: 'stands and keeps her balance. The button Push gives her a push; she steps to catch herself, or falls.',
  dance: 'dances on the spot to the music that the page plays or hears.',
  hands: 'holds her hands before her. The settings choose the pose of the fingers.',
  face: 'shows expressions, made by the muscles of her face. The settings choose the expression.',
  speak: 'says the text that you write, with a man\'s voice. Her lips and jaw move with the sound. The button Say starts it.',
  picnic: 'reaches among scraps for an apple core and tries to move it into a compost crate. Gust pushes her sideways. Replay repeats the layout.',
  bin: 'reaches into a bin to find an apple core by touch and lift it out.',
  pick: 'reaches up for apples on a low branch, turns each one off its stalk and holds it.',
}
const NEAR = { face: 'The view shows her face.', voice: 'The view shows mouth and throat from her left side, for the muscles of the voice.', hands: 'The view shows her hands.', feet: 'The view shows her feet.', trunk: 'The view shows her upper body.', above: 'The view is from above.', whole: 'The view shows her whole body.' }
/** scene: { task, place, view, trial: { picked, tried } or nothing } */
export function describe({ task, place, view, trial }) {
  const count = trial?.tried ? ` So far she has picked ${trial.picked} of ${trial.tried} apples.` : ''
  return `${WHO}, ${WHERE[place] ? WHERE[place] + ', ' : ''}${DOES[task] ?? 'stands before you.'}${count} ${NEAR[view] ?? NEAR.whole}`
}
/** say(text) is called when a state has stayed for STAY s and the last words are GAP s old. A change of a number alone (the tempo) is not said. */
export const STAY = 0.8, GAP = 3
export class Speaker {
  constructor(say) { this.say = say; this.said = this.key = null; this.since = this.last = -1e9 }
  step(text, now) { // now: s
    const key = (text ?? '').replace(/\d+/g, '#')
    if (key !== this.key) { this.key = key; this.since = now }
    if (!key || key === this.said || now - this.since < STAY || now - this.last < GAP) return
    this.said = key; this.last = now; this.say(text)
  }
}
