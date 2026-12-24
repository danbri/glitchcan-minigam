// The hair of a person from a worker, so that the page does not stop for the groom (0.6 s on a phone level). Lessons: skill faces, "The start of the page".
import HairWorker from './hair-worker.js?worker'
import { makeHair, openHair, packFace, packFields, warmUp } from '../../../docs/studies/faces/hair-made.js'

/** Starts the worker. Call it as early as possible: a page that is busy cannot load the program of a worker. Gives make(who, face, fields, level), which gives makeHair() of docs/studies/faces/hair-made.js.
 *  face: healed. If the browser does not start the worker, the page makes the same hair itself. */
export function hairMaker() {
  let worker = null, fault = ''; try { worker = new HairWorker(); worker.onerror = (e) => { fault = e.message || 'no worker' } } catch (e) { fault = e.message }
  return async ({ name, form }, face, fields, level) => {
    const who = { name, form }
    try {
      if (fault) throw Error(fault)
      const hair = await new Promise((yes, no) => { worker.onmessage = ({ data }) => yes(data.hair); worker.onerror = (e) => no(Error(e.message || 'no worker')); worker.postMessage({ who, face: packFace(face), fields: packFields(fields), level }) })
      return openHair(hair, who, face, fields)
    } catch (e) { console.warn('Hair without a worker: ' + e.message); return makeHair(who, face, fields, level) } finally { worker?.terminate() }
  }
}
export { warmUp }
