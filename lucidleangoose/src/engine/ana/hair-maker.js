// The hair of a person from a worker, so that the page does not stop for the groom (0.6 s on a phone level). Lessons: skill faces, "The start of the page".
import HairWorker from './hair-worker.js?worker'
import { makeHair, openHair, packFace, packFields, warmUp } from '../../../docs/studies/faces/hair-made.js'

/** face: healed. Gives makeHair() of docs/studies/faces/hair-made.js. If the browser does not start the worker, the page makes the same hair itself. */
export async function makeAside({ name, form }, face, fields, level) {
  const who = { name, form }; let worker
  try {
    worker = new HairWorker()
    const { hair } = await new Promise((yes, no) => { worker.onmessage = ({ data }) => yes(data); worker.onerror = (e) => no(Error(e.message || 'no worker')); worker.postMessage({ who, face: packFace(face), fields: packFields(fields), level }) })
    return openHair(hair, who, face, fields)
  } catch (e) { console.warn('Hair without a worker: ' + e.message); return makeHair(who, face, fields, level) } finally { worker?.terminate() }
}
export { warmUp }
