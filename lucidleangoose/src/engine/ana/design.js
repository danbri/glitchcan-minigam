// The body design of Ana for the shared panel (design-panel.js): keeps the design, gives its shapes to the picture and its text to the address.
// Another figure gives an object of the same form as world.bodyDesign. Record: docs/people-body/body-design.md.
import { CONTROLS, GIRTH, PRESETS, clean, designText, facts, partFor, readDesign, solve } from '../characters/body-design.js'
import { firstShapes, reshape } from './suit-body.js'

const FACTS = [['weight', 'Weight ≈', 'kg', 0], ['fat', 'Fat ≈', '%', 0], ['waistToHip', 'Waist : hips', '', 2], ['bust', 'Bust', 'cm', 0], ['waist', 'Waist', 'cm', 0], ['hip', 'Hips', 'cm', 0]]

/** changed(text, done): the picture has another body; text goes to the address. */
export function createDesign(world, changed) {
  let design = {}, now = solve({}), shown = true, first = null
  // Without a design it is the first body itself, not a copy: the picture then takes its usual way.
  const body = () => (shown && Object.keys(design).length ? now.shapes : firstShapes())
  const show = () => { const shapes = body(); if (world.character?.rebase) world.character.rebase(shapes); else reshape(shapes); world.revision++ }
  const set = (next, quiet = false) => { design = clean(next); now = solve(design, quiet ? { from: now, passes: 1 } : {}); shown = true; show(); changed(designText(design), !quiet) }
  return {
    controls: CONTROLS, presets: PRESETS, note: 'Her clothes, her fat layer and her muscle layer keep their first size: the design shows on skin and underwear. Muscle changes size, not yet how sharply each muscle shows. Height, bones, head, hands and feet stay the same. Weight and body fat are estimates from the tape.',
    /** Told when the clothes are back on. */
    get dressed() { return Object.keys(design).length ? 'The clothes are back. They keep their first size, so the new shape does not show under them.' : '' },
    get shapes() { return body() },
    get value() { return { ...design } },
    /** What a control shows: a word control its own number, a tape control what the tape reads, mm. */
    read: (id) => (GIRTH[id] ? now.want[id] : design[id] ?? 0),
    /** quiet: a finger still moves the control. */
    change(id, v, quiet = false) { set({ ...design, [id]: GIRTH[id] ? partFor(design, id, v) : v }, quiet) },
    replace: (next) => set(next), text: (text) => set(readDesign(text)),
    /** The present body beside the design: on shows the body of the start until it is off. */
    compare(on) { shown = !on; show() },
    get comparing() { return !shown },
    facts() { first ??= facts(solve({})); const f = facts(now); return FACTS.map(([id, label, unit, digits]) => ({ id, label, unit, value: f[id].toFixed(digits), change: +(f[id].toFixed(digits) - first[id].toFixed(digits)).toFixed(digits) })) },
  }
}
