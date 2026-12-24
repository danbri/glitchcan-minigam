// The live foot (foot-live.js) on its own thread, so that a picture never waits for it. First message: { stored, deep }. After that: { toes }.
import { nailNumbers } from '../characters/foot-form.js'
import { skinShapes } from '../characters/skin-shapes.js'
import { createFootLive } from './foot-live.js'
let foot = null, todo = null
// The first calculation at a place costs most, so the places near the toes are done in the pauses, 8 ms at a time.
const ahead = () => { const t = performance.now(); while (performance.now() - t < 8) if (todo.next().done) { postMessage({ warm: true }); return } setTimeout(ahead) }
onmessage = ({ data }) => {
  if (data.stored) { foot = createFootLive(skinShapes().limbs[0].parts, data.stored, data.deep); todo = foot.warm(); postMessage({ ready: true }); setTimeout(ahead); return }
  const t = performance.now(), { bricks, map } = foot.set(data.toes); postMessage({ bricks, map: map ? foot.map : null, nails: nailNumbers(data.toes), ms: performance.now() - t })
}
