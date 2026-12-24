// The hair of a person from a worker, so that the page does not stop for the groom (0.6 s on a phone level). Lessons: skill faces, "The start of the page".
import HairWorker from './hair-worker.js?worker'
import { collarOf } from './hair-collar.js'
import { makeHair, openHair, overCloth, packFace, packFields, warmUp } from '../../../docs/studies/faces/hair-made.js'

/** face: healed. a: the arrays of the clothes (clothes-mesh.js). Gives makeHair() of docs/studies/faces/hair-made.js and worn: the values of fields.chest with the shirt. If the browser does not start the worker, the page makes the same hair itself. */
export async function makeAside({ name, form }, face, fields, level, a) {
  const who = { name, form }, cloth = fields.chest && a.part ? collarOf(a) : null; let worker
  try {
    worker = new HairWorker()
    const { hair } = await new Promise((yes, no) => { worker.onmessage = ({ data }) => yes(data); worker.onerror = (e) => no(Error(e.message || 'no worker')); worker.postMessage({ who, face: packFace(face), fields: packFields(fields), level, cloth }) })
    return openHair(hair, who, face, fields)
  } catch (e) { console.warn('Hair without a worker: ' + e.message); return { ...makeHair(who, face, fields, level), worn: cloth && overCloth(fields.chest, cloth) } } finally { worker?.terminate() }
}
export { warmUp }
