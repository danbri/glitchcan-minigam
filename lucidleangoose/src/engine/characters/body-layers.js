// The layers of a person: clothes, optional underwear, skin, fat, muscles, bones with tendons and discs. Plain data and
// functions: no page, no renderer, no light, no camera. A world draws the surfaces with its own passes.
//   const file = readLayers(buffer)              // public/characters/ana-layers.bin (scripts/layers/)
//   const parts = layerSurfaces(file)            // typed arrays for each layer, rest pose, four bones for each point
//   const move = layerRig(file.rest, joints)     // layer-rig.js: (figure matrices) => all matrices
//   const shown = visibleLayers(layerState())    // what to draw, and how clear
// Sources, licences, measurements, faults: docs/people-body/body-layers.md.
import { boneIndex } from './layer-rig.js'

/** From the outside to the inside. */
export const LAYERS = Object.freeze([
  ['clothes', 'Clothes'],
  ['underwear', 'Underwear'],
  ['skin', 'Skin'],
  ['fat', 'Fat'],
  ['muscle', 'Muscles'],
  ['bone', 'Bones, discs and tendons'],
])
const KINDS = { bone: 0, tendon: 1, muscle: 2, disc: 3 }
/** Flat tendons that lie on the muscles. They go away with the muscles. */
const SHEET = /iliotibial|linea alba|inguinal/

/** Read the file. Coordinates come back in metres. */
export function readLayers(buffer) {
  const view = new DataView(buffer)
  if (view.getUint32(0) !== 0x4c474c31) throw Error('Not a layer file')
  const size = view.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, size)))
  const kinds = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array, u4: Uint32Array }, arrays = {}
  for (const [name, [offset, length, type]] of Object.entries(head.arrays)) arrays[name] = new kinds[type](buffer, 8 + size + offset, length)
  return { ...head, arrays }
}
const metres = (a) => Float32Array.from(a, (v) => v * 1e-4)

/** 1 is solid, between 0 and 1 is clear, 0 is taken away. A person is dressed unless a user asks. */
export const layerState = () => Object.fromEntries(LAYERS.map(([k]) => [k, 1]))
/** Take away the n outer layers. The last layer always stays. */
export function peel(n) {
  // Preserve saved peel depths. Both wardrobe rows belong to the outer step.
  const depth = Math.max(0, Math.round(n) || 0)
  const gone = Math.min(LAYERS.length - 1, depth ? depth + 1 : 0)
  return Object.fromEntries(LAYERS.map(([k], i) => [k, i < gone ? 0 : 1]))
}
/**
 * How clear each surface is drawn. Clothing layers have independent opacity. Head and
 * hands have no fat of their own and stay with skin or fat. Nothing is drawn below a solid skin.
 */
export function visibleLayers(state) {
  const { clothes, underwear, skin, fat, muscle, bone } = { ...layerState(), ...state }, bare = Math.max(skin, fat)
  const shut = skin >= 1, deep = shut || fat >= 1
  return { clothes, skin, underwear, fat: shut ? 0 : fat, muscle: deep ? 0 : muscle, bone: deep ? 0 : bone, head: bare, hands: bare }
}

/** Points, normals, four bones and weights (0 to 255) and triangles of each layer. The left side is the mirror image of the right. */
export function layerSurfaces(file) {
  const a = file.arrays, P = metres(a['part.p']), muscles = file.parts.filter((p) => p.k === KINDS.muscle)
  function gather(want) {
    const position = [], normal = [], bones = [], weights = [], part = [], fibre = [], index = []
    let n = 0
    for (const p of file.parts) {
      if (!want(p)) continue
      const [v0, vn] = p.v, [t0, tn] = p.t, m = muscles.indexOf(p)
      for (const left of p.n.includes('@') ? [0, 1] : [0]) {
        const f = left ? -1 : 1, link = p.l ? boneIndex(p.l, left) : -1
        for (let i = v0; i < v0 + vn; i++) {
          position.push(P[3 * i], P[3 * i + 1], f * P[3 * i + 2])
          normal.push(a['part.n'][3 * i], a['part.n'][3 * i + 1], f * a['part.n'][3 * i + 2])
          for (let k = 0; k < 4; k++) {
            const b = a['part.b'][4 * i + k]
            bones.push(link >= 0 ? (k ? 0 : link) : left ? file.mirror[b] : b)
            weights.push(link >= 0 ? (k ? 0 : 255) : a['part.w'][4 * i + k])
          }
          part.push(m < 0 ? p.k : 2 * m + left)
          if (p.a) fibre.push(p.a[0], p.a[1], f * p.a[2])
        }
        for (let j = t0; j < t0 + tn; j += 3) index.push(...[0, left ? 2 : 1, left ? 1 : 2].map((k) => a['part.i'][j + k] - v0 + n))
        n += vn
      }
    }
    return { position: new Float32Array(position), normal: new Int8Array(normal), bones: new Uint8Array(bones), weights: new Uint8Array(weights),
      part: new Uint16Array(part), fibre: new Float32Array(fibre), index: new Uint32Array(index) }
  }
  const position = metres(a['skin.p']), normal = a['skin.n'], shared = { normal, bones: a['skin.b'], weights: a['skin.w'] }
  const inner = position.slice(), edge = metres(a['wear.f']), all = a['skin.i'], cloth = []
  for (let i = 0; i < inner.length; i++) inner[i] -= .0018 * normal[i] / 127 // the skin itself is about 1.8 mm thick
  for (let j = 0; j < all.length; j += 3) if (Math.max(edge[all[j]], edge[all[j + 1]], edge[all[j + 2]]) > -.03) cloth.push(all[j], all[j + 1], all[j + 2])
  return {
    skin: { ...shared, position, index: all, thickness: metres(a['skin.fat']) },
    /** The hem is cut for each pixel by hem() in layer-gpu.js; `arm` is the share of the arm, where there is no cloth. */
    underwear: { ...shared, position: metres(a['wear.p']), arm: Float32Array.from(a['wear.a'], (v) => v / 255), index: new Uint16Array(cloth) },
    fat: { ...shared, position: inner, index: all },
    muscle: gather((p) => p.k === KINDS.muscle),
    sheet: gather((p) => SHEET.test(p.n)), // drawn with the muscles
    bone: gather((p) => p.k !== KINDS.muscle && !SHEET.test(p.n)),
  }
}

/** Offsets (metres) that keep the clothes of the figure outside the bare body, in the point order of figure.js. */
export const clothesOffset = (file) => Float32Array.from(file.arrays['cloth.d'], (v) => v * 1e-5)

/** Names, volume at rest (ml) and drives of the muscles, right and left one after the other: the order of `part`. */
export function muscleList(file) {
  return file.parts.filter((p) => p.k === KINDS.muscle).flatMap((p) => ['right', 'left'].map((side) =>
    ({ name: p.n.replace('@', side), volume: p.vol, axis: p.a, drive: side === 'right' ? p.r : p.f })))
}
/**
 * Work of each muscle, 0 to 1, from the activations of the 62 solver muscles; -1 where the solver has no drive for it.
 * The solver has muscle pairs on hinges, not these muscles, so this is a mapping by function.
 */
export function muscleWork(list, activation, out = new Float32Array(list.length)) {
  list.forEach((m, i) => {
    if (!m.drive.length) { out[i] = -1; return }
    let s = 0
    for (const [k, w] of m.drive) s += w * activation[k]
    out[i] = Math.min(1, Math.max(0, s))
  })
  return out
}
