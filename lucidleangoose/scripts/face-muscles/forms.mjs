// Forms of the face and jaw muscles of Ana: our own simple shapes. Lines from origin (u = 0) to insertion (u = 1), in the frame of docs/studies/faces/muscles.json (cm, left side:
// x to her left, y up, z forward; [x, y] takes the skin in front). The attachments are those of muscles.json, moved by at most some mm to the bone of her own skull. Which bone, which
// muscle lies over which and the way of the fibres: Gray's Anatomy (H. Gray, 20th edition 1918, public domain), "The Muscles of the Head"; Standring, Gray's Anatomy, 41st edition,
// chapters on face, scalp and infratemporal region. No mesh of an atlas was copied. The bake (bake.mjs) puts each point between bone and skin.
//   lines: across the muscle. over: depth of the middle under the skin, mm, or 'bone': on the bone. rise: share of the length after which it has left the bone. fall: share before the end where it goes back.
//   half: greatest half thickness, mm. grow: how much thicker with full activation. ends: [mm of pale tendon at the origin, at the insertion]. jaw: 'end': the origin is on the skull and the
//   insertion on the jaw bone. sink: how much deeper at the insertion, mm. ragged: how far the strands end apart, share of the length. ray: [x, y, z] the way in to the bone in place of the skin normal; off: mm from the bone.
export const FORMS = {
  frontalisInner: { lines: [[[0.95, 10.9], [0.55, 8.4], [0.4, 5.3]], [[1.9, 11.1], [1.55, 8.4], [1.4, 5.3]], [[2.9, 11.0], [2.75, 8.3], [2.5, 5.4]]], over: 2.6, rise: 0.02, half: 0.9, grow: 0.5, ends: [12, 0] },
  frontalisOuter: { lines: [[[3.0, 11.0], [2.85, 8.3], [2.6, 5.4]], [[4.3, 10.4], [4.15, 8.0], [3.8, 5.4]], [[5.5, 9.3, 5.8], [5.45, 7.4, 7.0], [5.05, 5.1, 8.5]]], over: 2.6, rise: 0.02, half: 0.9, grow: 0.5, ends: [12, 0] },
  corrugator: { lines: [[[0.55, 5.15], [1.7, 5.95], [3.3, 6.75]], [[0.85, 4.75], [2.0, 5.4], [3.75, 6.15]]], over: 'bone', rise: 1, fall: 0.25, end: 2.4, half: 1.0, grow: 0.8, ends: [2, 0] },
  procerus: { lines: [[[0.06, 3.1], [0.07, 4.7], [0.16, 6.5]], [[0.6, 3.0], [0.55, 4.5], [1.05, 6.2]]], over: 3.0, rise: 0.75, half: 0.9, grow: 0.7, ends: [4, 0] },
  oculiOrbital: { ring: 'eye', from: 0.455, to: 1, over: 2.2, half: 0.95, grow: 0.7 },
  oculiLid: { ring: 'eye', from: 0.03, to: 0.45, over: 1.0, half: 0.4, grow: 0.5 },
  zygomaticusMajor: { lines: [[[5.75, 0.95, 7.2], [4.3, -1.15], [2.72, -3.1]], [[6.15, 0.35, 6.7], [4.75, -1.9], [2.95, -3.75]]], over: 3.2, rise: 0.3, half: 1.7, grow: 0.7, ends: [5, 2] },
  zygomaticusMinor: { lines: [[[4.5, 1.15], [3.2, -0.55], [1.85, -2.3]], [[5.05, 0.8], [3.75, -1.0], [2.2, -2.6]]], over: 3.0, rise: 0.3, half: 1.1, grow: 0.7, ends: [4, 2] },
  levatorLabii: { lines: [[[2.05, 1.5], [1.85, -0.3], [1.2, -2.1]], [[2.95, 1.35], [2.5, -0.45], [1.6, -2.25]], [[3.9, 1.2], [3.1, -0.6], [2.05, -2.45]]], over: 4.2, rise: 0.45, half: 1.1, grow: 0.7, ends: [3, 2] },
  levatorAlaeque: { lines: [[[0.72, 3.5], [0.92, 1.7], [1.12, 0.1], [0.75, -1.85]], [[1.25, 3.35], [1.5, 1.6], [1.68, -0.15], [1.35, -2.05]]], over: 2.4, rise: 0.25, half: 0.9, grow: 0.7, ends: [3, 1] },
  levatorAnguli: { lines: [[[1.95, 0.15], [2.05, -1.5], [2.45, -3.2]], [[3.15, 0.05], [3.0, -1.6], [2.95, -3.45]]], over: 'bone', rise: 1, fall: 0.55, end: 4.6, half: 1.3, grow: 0.7, ends: [3, 2] },
  nasalis: { lines: [[[2.2, -0.1], [1.2, 1.15], [0.04, 2.05]], [[2.0, -1.0], [1.1, 0.35], [0.04, 1.15]]], over: 1.6, rise: 0.3, half: 0.6, grow: 0.7, ends: [3, 5] },
  risorius: { lines: [[[5.7, -2.4, 6.6], [4.6, -3.05, 8.0], [2.95, -3.45]], [[5.6, -3.4, 6.4], [4.6, -3.75, 7.8], [3.0, -3.95]]], over: 3.6, rise: 0.02, half: 0.75, grow: 0.8, ends: [4, 2], ragged: [0.22, 0] },
  buccinator: { lines: [[[4.6, -0.7, 5.8], [4.2, -1.7, 7.9], [2.75, -3.2]], [[4.6, -2.8, 5.6], [4.3, -3.4, 7.9], [2.9, -3.65]], [[4.7, -4.7, 5.7], [4.2, -4.7, 7.9], [2.85, -4.1]]], over: 8.5, rise: 0.02, fall: 0.35, end: 5.2, half: 1.3, grow: 0.6, ends: [4, 2] },
  orisOuter: { ring: 'mouth', from: 0.5, to: 1, over: 2.6, half: 1.05, grow: 0.7 },
  orisInner: { ring: 'mouth', from: 0.02, to: 0.47, over: 2.1, half: 1.2, grow: 0.7 },
  depressorAnguli: { lines: [[[2.35, -7.0], [2.45, -5.4], [2.62, -3.95]], [[3.4, -6.7], [3.05, -5.3], [2.8, -3.9]], [[4.5, -6.1], [3.7, -5.1], [3.0, -3.85]]], over: 2.6, rise: 0.3, half: 1.2, grow: 0.7, ends: [3, 2] },
  depressorLabii: { lines: [[[1.15, -7.15], [0.85, -6.0], [0.45, -4.95]], [[2.2, -6.9], [1.6, -5.7], [1.05, -4.85]], [[3.3, -6.5], [2.4, -5.4], [1.65, -4.7]]], over: 3.7, rise: 0.45, half: 1.0, grow: 0.7, ends: [3, 2] },
  mentalis: { lines: [[[0.12, -5.35], [0.16, -6.3], [0.3, -7.45]], [[0.85, -5.5], [0.95, -6.4], [1.25, -7.25]]], over: 'bone', rise: 1, fall: 0.75, end: 2.2, half: 1.7, grow: 0.7, ends: [2, 0] },
  platysma: { lines: [[[2.3, -6.6, 9.3], [2.0, -8.2, 7.3], [1.7, -9.8, 6.0], [1.6, -11.6, 5.2]], [[3.6, -5.9, 8.3], [3.4, -7.6, 6.4], [3.3, -9.4, 5.2], [3.2, -11.6, 4.6]], [[4.7, -5.1, 6.9], [4.5, -6.9, 5.3], [4.4, -8.9, 4.0], [4.3, -11.2, 3.6]], [[5.2, -4.4, 5.6], [5.1, -6.2, 4.4], [5.1, -8.2, 3.2], [5.0, -10.6, 2.8]]], over: 2.6, sink: 4.5, rise: 0.12, half: 0.5, grow: 0.6, ends: [5, 0], ragged: [0, 0.62], tone: 1.05 },
  masseter: { lines: [[[5.8, 0.2, 7.3], [5.8, -2.4, 6.5], [5.2, -5.2, 5.6]], [[6.4, 0.7, 5.7], [6.2, -2.0, 4.9], [5.2, -5.2, 4.3]], [[6.8, 1.0, 3.9], [6.5, -1.6, 3.4], [5.2, -4.7, 2.7]]], ray: [-1, 0, 0], off: 0.4, half: 3.6, grow: 0.35, ends: [6, 3], jaw: 'end' },
  temporalis: { lines: [[[5.6, 5.4, 6.9], [6.1, 3.2, 6.3], [5.05, 1.2, 6.1], [4.8, -0.3, 6.15]], [[6.6, 7.8, 5.0], [7.0, 4.6, 5.1], [5.1, 1.2, 5.95], [4.8, -0.25, 6.05]], [[7.1, 9.2, 2.4], [7.6, 5.6, 3.4], [5.15, 1.3, 5.8], [4.8, -0.25, 5.95]], [[7.9, 8.4, -0.8], [7.9, 5.0, 2.0], [5.2, 1.4, 5.6], [4.8, -0.35, 5.85]], [[8.3, 6.4, -3.2], [7.9, 4.0, 1.0], [5.2, 1.35, 5.45], [4.8, -0.45, 5.75]], [[8.2, 4.1, -3.9], [7.8, 3.0, 0.6], [5.15, 1.3, 5.3], [4.8, -0.6, 5.65]]], ray: [-1, -0.25, 0], reach: 0.007, off: 0.2, half: 2.2, grow: 0.4, ends: [0, 14], jaw: 'end' }, // the end: the coronoid process, inside the cheek bone
  levatorPalpebrae: { lines: [[[2.0, 4.9, 5.2], [2.4, 5.65, 7.9], [2.3, 5.0, 9.3]], [[2.6, 4.9, 5.2], [3.4, 5.75, 7.9], [3.4, 5.15, 9.45]], [[3.1, 4.8, 5.2], [4.4, 5.6, 7.7], [4.5, 4.9, 9.1]]], free: true, half: 0.5, grow: 0.5, ends: [2, 5] },
  pterygoid: { lines: [[[3.1, 0.3, 5.7], [4.0, 0.5, 4.4], [4.9, 0.6, 3.1]], [[3.2, -1.3, 5.8], [4.1, -0.6, 4.5], [4.9, 0.0, 3.1]]], free: true, half: 2.6, grow: 0.4, ends: [2, 4], jaw: 'end' },
  // openers (digastric) has its two bellies in src/engine/ana/voice-forms.js, with the tongue bone and the floor of the mouth
}
/** Cartilage of the nose, so that the nose has its form when the skin is away: our own form, in the layer of joints and cartilage. */
export const CARTILAGE = { lines: [[[0.02, 3.3], [0.02, 1.6], [0.02, 0.2], [0.02, -0.95]], [[0.42, 3.2], [0.5, 1.6], [0.55, 0.3], [0.45, -1.0]], [[0.8, 2.8], [1.0, 1.3], [1.1, 0.35], [0.95, -0.8]], [[1.05, 2.3], [1.35, 0.9], [1.55, 0.1], [1.45, -0.85]]], over: 3.4, rise: 0, half: 0.8, grow: 0, ends: [0, 0], tone: 0 }
