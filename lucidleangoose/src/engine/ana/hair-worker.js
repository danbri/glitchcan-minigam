// Makes a head of hair away from the page: hair-maker.js sends the face, the fields and the collar, and the arrays go back by transfer.
import { buffersIn, makeHair, openFace, openFields, overCloth, packHair } from '../../../docs/studies/faces/hair-made.js'
self.onmessage = ({ data: { who, face, fields, level, cloth } }) => {
  const t = performance.now(), hair = { ...packHair(makeHair(who, openFace(face), openFields(fields), level)), worn: cloth && overCloth(fields.chest, cloth) }
  self.postMessage({ hair, ms: performance.now() - t }, buffersIn(hair))
}
