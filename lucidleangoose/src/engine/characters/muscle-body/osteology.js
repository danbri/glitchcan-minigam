// Ana's mechanical landmarks, in mm in each link frame (model.js). +X anterior,
// +Y superior, +Z right. Same mass, round-cone and mirror nodes as body-doc.
// This is an analytic inner field. Keep the more detailed scanned bone layer.
import { maxillary, ostium } from '../../ana/sinuses.js'
import { LINK } from './model.js'
import { sub, mul, len, dot, tmv } from './vec.js'

const mass = (id, at, radii) => ({ type: 'mass', id, params: { at, radii, turn: [0, 0, 0], blend: 0 } })
const rod = (id, from, to, r1, r2 = r1) => ({ type: 'round-cone', id, params: { from, to, r1, r2, blend: 0 } })
const pair = child => ({ type: 'mirror', axis: 'z', child })
const bone = (link, id, sites, shapes, cuts = []) => ({
  type: 'subtract', id, link, anatomy: { tissue: 'bone', sites },
  children: [{ type: 'union', children: shapes }, ...cuts],
})

// Sites and guides are separate. A guide turns the tendon, it is not an insertion.
// Circular sagittal sections support tendon wrapping at the two extensor joints.
export const skeleton = { type: 'union', children: [
  pair(bone('chest', 'shoulder girdle', {
    clavicle: [36, 324, 125], acromion: [1, 339, 188], spine: [-52, 319, 117],
    supra: [-63, 315, 104], infra: [-66, 279, 107], subscapular: [-43, 278, 113],
    coracoid: [35, 309, 161], supraglenoid: [13, 319, 161], infraglenoid: [-6, 273, 158],
    sternum: [69, 245, 20], ribs: [-69, 113, 90],
    costal: [61, 191, 38], lateralRib: [8, 92, 119], transverse: [-62, 106, 25],
    cervical: [-56, 292, 18], manubrium: [69, 309, 24],
  }, [
    rod('costal cartilage', [7, 93, 116], [59, 187, 37], 6, 6),
    rod('costal margin', [59, 187, 37], [66, 203, 8], 7),
    rod('upper transverse process', [-52, 292, 0], [-57, 292, 20], 7),
    rod('sternal margin', [68, 212, 13], [67, 292, 12], 7, 6),
    rod('lower rib posterior', [-65, 115, 13], [-59, 114, 90], 7, 6),
    rod('lower rib lateral', [-59, 114, 90], [6, 90, 117], 6, 5),
    rod('clavicle medial', [68, 302, 17], [48, 320, 94], 9, 7),
    rod('clavicle lateral', [48, 320, 94], [0, 331, 174], 7, 10),
    mass('scapular blade', [-56, 264, 100], [10, 64, 33]),
    rod('lateral border', [-52, 205, 98], [0, 286, 154], 8, 12),
    rod('scapular spine', [-61, 306, 84], [-7, 332, 168], 8, 11),
    rod('acromion', [-8, 332, 164], [9, 332, 192], 11, 8),
    rod('coracoid', [4, 303, 150], [33, 310, 159], 10, 6),
    mass('glenoid', [6, 297, 152], [20, 29, 14]),
  ], [mass('glenoid socket', [11, 297, 184], [25, 25, 25])])),
  pair(bone('upper', 'humerus', {
    tuberosity: [-5, -135, 37], greater: [0, 12, 21], posterior: [-17, 5, 16],
    lesser: [19, 0, 10], crest: [18, -40, 5], floor: [10, -52, -6],
    medialEpicondyle: [-7, -274, 11], lateralEpicondyle: [-14, -271, 71],
    brachialis: [8, -139, 21], triceps: [-21, -121, 18],
  }, [
    mass('humeral head', [0, 0, 0], [23, 23, 23]),
    mass('greater tubercle', [0, 1, 18], [15, 17, 10]),
    rod('bicipital ridge', [16, -6, 4], [11, -74, 8], 7, 5),
    rod('surgical neck', [0, 0, 6], [-4, -72, 14], 19, 12),
    rod('humeral shaft', [-4, -72, 14], [-13, -256, 39], 12, 10),
    mass('deltoid tuberosity', [-6, -135, 30], [8, 23, 8]),
    mass('trochlea', [-12, -278.487, 41], [21, 20, 31]),
  ])),
  pair(bone('fore', 'ulna and radius', {
    supinator: [6, -61, 21], radialShaft: [8, -105, 23],
    volar: [-1, -205, -14], dorsal: [8, -199, 29],
    volarUlnar: [-10, -187, -12], dorsalRadius: [12, -196, 27],
    radial: [17, -46, -3], ulnar: [14, -34, -8], olecranon: [-24, 4, -9],
  }, [
    rod('radius', [6, -14, 13], [6, -234, 21], 10, 12),
    mass('radial tuberosity', [12, -46, 4], [8, 11, 10]),
    rod('ulna', [5, -28, -8], [-4, -229, -6], 11, 6),
    rod('olecranon', [-21, 8, -8], [-3, -37, -8], 10, 12),
  ])),
  // Only the right hand has independent digits on the 17-link rig.
  bone('palm', 'metacarpals', {
    radialPalm: [9, -42, -6], ulnarPalm: [-28, -44, -5],
    radialBack: [8, -52, 14], ulnarBack: [-29, -45, 12],
  }, [
    rod('second metacarpal', [5, -12, 4], [6, -79, 4], 11, 8),
    rod('third metacarpal', [-20, -12, 4], [-29, -79, 4], 12, 9),
    rod('first metacarpal', [-12, -9, -11], [-11, -66, -42], 10, 7),
  ]),
  ...['finger', 'finger2', 'thumb'].map(link => bone(link, link + ' phalanges', {
    [link + 'Pad']: [0, -48, link === 'thumb' ? 7 : -7], [link + 'Back']: [0, -48, link === 'thumb' ? -7 : 7],
  }, [rod(link + ' shaft', [0, 0, 0], [0, -68, 0], 8, 6)])),
  pair(bone('pelvis', 'os coxae', {
    sacroiliac: [-68, 75, 74], crestFront: [26, 89, 108], crestBack: [-54, 100, 116],
    symphysis: [47, -44, 10],
    aiis: [37, 45, 102], iliac: [12, 89, 89], gluteal: [-22, 100, 118],
    posteriorIlium: [-65, 64, 79], ischial: [-49, -66, 64], pubis: [39, -45, 25],
  }, [
    mass('iliac wing', [-19, 84, 99], [61, 52, 21]),
    rod('iliac crest', [-66, 103, 91], [24, 112, 102], 13, 12),
    rod('ischium', [-46, -68, 64], [-10, 16, 80], 14, 20),
    rod('superior pubic ramus', [-2, -4, 76], [44, -43, 10], 16, 10),
    rod('inferior pubic ramus', [44, -43, 10], [-46, -68, 64], 9, 11),
    mass('acetabular rim', [0, 8, 73], [35, 38, 26]),
  ], [mass('acetabulum', [0, 0, 93.53], [26, 26, 26])])),
  bone('pelvis', 'sacrum', {}, [mass('sacral base', [-62, 63, 0], [24, 45, 64]),
    rod('sacral apex', [-72, 58, 0], [-61, -25, 0], 22, 11)]),
  pair(bone('thigh', 'femur', {
    lesserTrochanter: [-13, -48, 25], greaterTrochanter: [0, -17, 62],
    tuberosityFemur: [-21, -114, 39], lineaAspera: [-14, -201, 18],
    lateralLip: [-12, -120, 49], medialLip: [-12, -168, 11], anteriorShaft: [19, -149, 29],
    medialCondyle: [-17, -416, -25], lateralCondyle: [-17, -416, 14],
  }, [
    mass('femoral head', [0, 0, 0], [24, 24, 24]),
    rod('femoral neck', [0, 0, 0], [-5, -36, 47], 15, 17),
    mass('greater trochanter', [-4, -25, 51], [18, 29, 16]),
    mass('lesser trochanter', [-13, -47, 28], [11, 14, 10]),
    rod('linea aspera', [-17, -94, 37], [-11, -271, 13], 6, 5),
    rod('proximal shaft', [-5, -36, 47], [5, -226, 20], 17, 14),
    rod('distal shaft', [5, -226, 20], [-5, -423, -6], 14, 18),
    mass('medial condyle', [-9, -447, -27], [29, 29, 19]),
    mass('lateral condyle', [-8, -447, 12], [28, 28, 18]),
    mass('trochlear groove', [10, -443, -7.53], [18, 25, 24]),
  ])),
  pair(bone('shank', 'patella', {}, [mass('patellar body', [39, 0, 0], [11, 21, 19])])),
  pair(bone('shank', 'tibia and fibula', {
    tibialTuberosity: [37, -54, 0], pes: [3, -58, -25], fibularHead: [-9, -41, 34],
    popliteal: [-21, -37, -13], tibia: [11, -102, 12], solealLine: [-15, -126, 2],
    fibula: [-4, -80, 32], posteriorTibia: [-9, -116, -10],
  }, [
    mass('tibial plateau', [0, -36, 0], [26, 14, 36]),
    mass('tubercle', [24, -55, 0], [14, 17, 12]),
    rod('tibial shaft', [6, -41, -3], [5.54, -420, -13], 21, 12),
    rod('fibula', [-7, -42, 30], [2, -433, 13], 9, 6),
  ])),
  pair(bone('foot', 'hindfoot and arch', {
    achilles: [-50, -40, 0], cuneiform: [75, -44, -24], navicular: [48, -40, -22], fifth: [77, -51, 29],
  }, [
    mass('talus', [7, -14, 0], [25, 17, 19]),
    mass('calcaneus', [-22, -45, 0], [30, 21, 20]),
    rod('medial arch', [13, -31, 0], [86, -50, -26], 18, 12),
    rod('lateral arch', [4, -40, 0], [82, -54, 25], 17, 11),
  ])),
  bone('chest', 'thoracic attachments', {}, [
    rod('sternal body', [66, 189, 0], [68, 305, 0], 14, 17),
    rod('thoracic spine', [-69, 4, 0], [-52, 322, 0], 22, 16),
  ]),
  bone('head', 'cranial vault', {}, [
    mass('neurocranium', [-4, 143, 0], [93, 79, 72]),
    mass('cranial base', [1, 89, 0], [60, 25, 56]),
  ], [mass('intracranial space', [-7, 147, 0], [84, 68, 64])]),
  pair(bone('head', 'midface', { tmj: [-14, 68, 51], mastoid: [-32, 76, 51], occipital: [-64, 91, 29] }, [
    rod('mastoid process', [-31, 91, 49], [-31, 73, 50], 10, 6),
    rod('nuchal line', [-73, 95, 8], [-38, 83, 49], 7, 8),
    mass('maxilla', [53, 86, 26], [31, 28, 24]),
    rod('zygomatic arch', [-15, 78, 54], [56, 95, 55], 7, 9),
    mass('hard palate', [58, 63, 14], [27, 5, 20]),
  ], [maxillary.child])),
  pair(bone('head', 'mandible', { condyle: [-14, 68, 51], angle: [-2, 16, 45], chin: [75, 16, 4] }, [
    mass('condylar head', [-14, 68, 51], [7, 6, 11]),
    rod('ramus', [-14, 68, 51], [-2, 16, 45], 6, 11),
    rod('coronoid process', [1, 24, 46], [10, 68, 48], 10, 5),
    rod('body of mandible', [-2, 16, 45], [75, 16, 4], 11, 13),
  ])),
], cuts: [
  maxillary, ostium(),
  pair(mass('orbit', [75, 118, 32], [26, 19, 21])),
  mass('nasal passage', [61, 89, 0], [34, 24, 11]),
] }

export function bones(doc = skeleton) {
  return doc.children.flatMap(node => {
    const mirror = node.type === 'mirror', bone = mirror ? node.child : node
    return (mirror ? [1, -1] : [1]).map(side => {
      const name = side === -1 && LINK[bone.link + 'Left'] !== undefined ? bone.link + 'Left' : bone.link
      return { ...bone, side, body: LINK[name], cuts: doc.cuts }
    })
  })
}

// Conservative ellipsoid bound, exact distance to a cone with rounded ends.
// Keep distances in mm until returning to the solver.
function distance({ type, params: q }, p) {
  if (type === 'mass') return (len(sub(p, q.at).map((x, i) => x / q.radii[i])) - 1) * Math.min(...q.radii)
  const axis = sub(q.to, q.from), h = len(axis), slope = (q.r1 - q.r2) / h
  const y = dot(sub(p, q.from), axis) / h, x = Math.sqrt(Math.max(0, dot(sub(p, q.from), sub(p, q.from)) - y*y))
  const a = Math.sqrt(1 - slope*slope), k = -slope*x + a*y
  return k < 0 ? Math.hypot(x, y) - q.r1 : k > a*h ? Math.hypot(x, y-h) - q.r2 : a*x + slope*y - q.r1
}

function localDistance(piece, p) {
  const [solid, ...cuts] = piece.children
  let h = Math.min(...solid.children.map(node => distance(node, p)))
  for (const cut of cuts) h = Math.max(h, -distance(cut, p))
  return h
}

// Fit attachment seeds to their own field once when compiling the rig.
// A central difference also works on the conservative ellipsoid bound.
// Reject bad edits rather than attaching to a neighbouring bone across space.
export function attachment(piece, seed) {
  let p = seed
  for (let i = 0; i < 16; i++) {
    const d = localDistance(piece, p)
    if (Math.abs(d) < 0.01 && len(sub(p, seed)) < 18) return p
    const g = p.map((x, j) => {
      const at = t => localDistance(piece, p.map((y, k) => j === k ? x + t : y))
      return (at(0.01) - at(-0.01)) / 0.02
    })
    p = sub(p, mul(g, d / Math.max(dot(g, g), 1e-8)))
  }
  throw RangeError('Cannot fit attachment on ' + piece.id + ' near ' + seed)
}

/** Query the mechanical field at a world position in metres. Jaw opening in radians. */
export function boneDistance(kin, point, opening = 0, pieces = bones(), q = []) {
  let d = Infinity
  for (const piece of pieces) {
    const b = piece.body, p = mul(tmv(kin.r[b], sub(point, kin.p[b])), 1000)
    p[2] *= piece.side
    if (piece.id === 'patella') {
      // Bisect the sagittal turn between femur and tibia.
      const a = (q[piece.side > 0 ? 20 : 26] || 0) / 2
      const [x, y] = p
      p[0] = Math.cos(a)*x + Math.sin(a)*y
      p[1] = Math.cos(a)*y - Math.sin(a)*x
    }
    if (piece.id === 'mandible') {
      const [x, y] = piece.anatomy.sites.condyle, q = Math.min(0.65, Math.max(0, opening))
      const c = Math.cos(q), s = Math.sin(q), u = p[0] - x - 14*q, v = p[1] - y + 5*q
      p[0] = x + c*u - s*v
      p[1] = y + s*u + c*v
    }
    let h = localDistance(piece, p)
    if (b === LINK.head && piece.id !== 'mandible') {
      for (const cut of piece.cuts) {
        const mirrored = cut.type === 'mirror'
        h = Math.max(h, -distance(mirrored ? cut.child : cut, mirrored ? [p[0], p[1], Math.abs(p[2])] : p))
      }
    }
    d = Math.min(d, h)
  }
  return d / 1000
}
