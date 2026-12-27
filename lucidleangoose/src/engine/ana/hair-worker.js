// Makes a head of hair away from the page: hair-maker.js sends the face and the fields, and the arrays go back by transfer.
import { buffersIn, makeHair, openFace, openFields, packHair } from '../../../docs/studies/faces/hair-made.js'
self.onmessage = ({ data: { who, face, fields, level } }) => {
  const t = performance.now(), hair = packHair(makeHair(who, openFace(face), openFields(fields), level))
  self.postMessage({ hair, ms: performance.now() - t }, buffersIn(hair))
}
