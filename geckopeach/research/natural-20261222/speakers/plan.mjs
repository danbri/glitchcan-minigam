// ctrl/plantracks.mjs with the planner of another voice.  node plan.mjs <man|woman> <ref.json> <out.json>
import { VOICES } from '../../../src/voices.js'
const [v, ref, out] = process.argv.slice(2)
VOICES.man = VOICES[v] // ceiling.mjs and plantracks.mjs read VOICES.man when they are loaded
process.argv = [...process.argv.slice(0, 2), ref, out]
await import('../ctrl/plantracks.mjs')
