// The body design of Ana for the shared panel (design-panel.js): keeps the design, gives its shapes to the picture and its text to the address.
// Another figure gives an object of the same form as world.bodyDesign. Record: docs/people-body/body-design.md.
import { CONTROLS, GIRTH, PRESETS, clean, designText, facts, partFor, readDesign, solve } from '../characters/body-design.js'
import { firstShapes, reshape } from './suit-body.js'
import { START, startShapes } from './start-body.js'

const FACTS = [['weight', 'Weight ≈', 'kg', 0], ['fat', 'Fat ≈', '%', 0], ['waistToHip', 'Waist : hips', '', 2], ['bust', 'Bust', 'cm', 0], ['waist', 'Waist', 'cm', 0], ['hip', 'Hips', 'cm', 0]]

const same = (d) => designText(d) === designText(START)
/** For the address: nothing for the body of the start; a design without any change is another body, so it needs a word. */
const addressOf = (d) => (same(d) ? '' : designText(d) || 'soft.0')

/** changed(text, done): the picture has another body; text goes to the address. */
export function createDesign(world, changed) {
  let design = { ...START }, now = solve(design), shown = true, first = null
  // The bodies of the start and of the empty design are the stored ones, not copies.
  const body = () => (!shown || same(design) ? startShapes() : Object.keys(design).length ? now.shapes : firstShapes())
  const show = () => { const shapes = body(); if (world.character?.rebase) world.character.rebase(shapes); else reshape(shapes); world.revision++ }
  const set = (next, quiet = false) => { design = clean(next); now = solve(design, quiet ? { from: now, passes: 1 } : {}); shown = true; show(); changed(addressOf(design), !quiet) }
  return {
    controls: CONTROLS, presets: PRESETS, note: 'Skin, underwear and clothes follow the design. The fat layer and the muscle layer keep their first size. Muscle changes size, not yet how sharply each muscle shows. Height, bones, head, hands and feet stay the same. Weight and body fat are estimates from the tape.',
    /** Told when the clothes are back on. */
    get dressed() { return !same(design) ? 'The clothes are back, in the size of the new body.' : '' },
    get shapes() { return body() },
    /** The design of the start, for the button that goes back to it. */
    start: START,
    get value() { return { ...design } },
    /** What a control shows: a word control its own number, a tape control what the tape reads, mm. */
    read: (id) => (GIRTH[id] ? now.want[id] : design[id] ?? 0),
    /** quiet: a finger still moves the control. */
    change(id, v, quiet = false) { set({ ...design, [id]: GIRTH[id] ? partFor(design, id, v) : v }, quiet) },
    replace: (next) => set(next), text: (text) => set(readDesign(text)),
    /** The present body beside the design: on shows the body of the start until it is off. */
    compare(on) { shown = !on; show() },
    get comparing() { return !shown },
    facts() { first ??= facts(solve(START)); const f = facts(now); return FACTS.map(([id, label, unit, digits]) => ({ id, label, unit, value: f[id].toFixed(digits), change: +(f[id].toFixed(digits) - first[id].toFixed(digits)).toFixed(digits) })) },
  }
}
